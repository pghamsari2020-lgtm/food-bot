"use strict";


let data = null;


// ========================================
// DOM
// ========================================

const input =
    document.getElementById("messageInput");

const sendButton =
    document.getElementById("sendButton");

const messages =
    document.getElementById("messages");

const typing =
    document.getElementById("typing");

const clearButton =
    document.getElementById("clearButton");

const welcome =
    document.getElementById("welcome");

const connectionStatus =
    document.getElementById("connectionStatus");

const connectionText =
    document.getElementById("connectionText");

const toast =
    document.getElementById("toast");


// ========================================
// LOAD JSON
// ========================================

async function loadJSON() {

    try {

        const response =
            await fetch("./intent.json", {
                cache: "no-store"
            });

        if (!response.ok) {
            throw new Error(
                "HTTP " + response.status
            );
        }

        data =
            await response.json();

        if (
            !data.intents ||
            !Array.isArray(data.intents)
        ) {
            throw new Error(
                "intents در JSON وجود ندارد."
            );
        }

        if (
            !data.foods ||
            !Array.isArray(data.foods)
        ) {
            throw new Error(
                "foods در JSON وجود ندارد."
            );
        }

        connectionStatus.textContent =
            "سیستم فعال است";

        connectionText.textContent =
            "intent.json متصل شد";

        const dot =
            document.querySelector(
                ".connection-dot"
            );

        dot.style.background =
            "#38e58c";

        dot.style.boxShadow =
            "0 0 12px rgba(56,229,140,.8)";

        console.log(
            "FoodBot JSON loaded."
        );

    } catch (error) {

        console.error(
            "JSON ERROR:",
            error
        );

        connectionStatus.textContent =
            "خطا در اتصال";

        connectionText.textContent =
            "intent.json پیدا نشد";

        addBotMessage(
            "⚠️ فایل intent.json بارگذاری نشد.\n\nلطفاً پروژه را با Local Server اجرا کن:\n\npython -m http.server 8000"
        );
    }
}


// ========================================
// NORMALIZE
// ========================================

function normalize(text) {

    return String(text)
        .toLowerCase()

        .replace(/ي/g, "ی")
        .replace(/ى/g, "ی")
        .replace(/ك/g, "ک")

        .replace(/ۀ/g, "ه")
        .replace(/ة/g, "ه")

        .replace(
            /[ًٌٍَُِّْـ]/g,
            ""
        )

        .replace(
            /[؟?!.,،؛:()[\]{}"'`]/g,
            " "
        )

        .replace(
            /\s+/g,
            " "
        )

        .trim();
}


// ========================================
// RANDOM RESPONSE
// ========================================

function randomResponse(list) {

    if (
        !Array.isArray(list) ||
        list.length === 0
    ) {
        return "پاسخی برای این پیام وجود ندارد.";
    }

    return list[
        Math.floor(
            Math.random() * list.length
        )
    ];
}


// ========================================
// FIND INTENT
// ========================================

function findIntent(text) {

    if (!data) {
        return null;
    }

    const userText =
        normalize(text);

    let bestIntent = null;

    let bestScore = 0;

    for (const intent of data.intents) {

        if (
            !Array.isArray(
                intent.patterns
            )
        ) {
            continue;
        }

        for (
            const pattern
            of intent.patterns
        ) {

            const p =
                normalize(pattern);

            if (!p) {
                continue;
            }

            // Exact match

            if (userText === p) {
                return intent;
            }

            // Full phrase inside text

            if (
                userText.includes(p)
            ) {

                const score =
                    p.length + 100;

                if (
                    score > bestScore
                ) {

                    bestScore =
                        score;

                    bestIntent =
                        intent;
                }
            }

            // Word matching

            const words =
                p.split(" ");

            let matched = 0;

            for (
                const word
                of words
            ) {

                if (
                    word.length >= 2 &&
                    userText.includes(word)
                ) {
                    matched++;
                }
            }

            if (matched > 0) {

                const score =
                    matched /
                    words.length;

                if (
                    score > bestScore
                ) {

                    bestScore =
                        score;

                    bestIntent =
                        intent;
                }
            }
        }
    }

    return bestIntent;
}


// ========================================
// EXTRACT INGREDIENTS
// ========================================

function extractIngredients(text) {

    if (
        !data ||
        !data.ingredient_aliases
    ) {
        return [];
    }

    const normalizedText =
        normalize(text);

    const aliases =
        data.ingredient_aliases;

    const found = [];

    const keys =
        Object.keys(aliases)
            .sort(
                (a, b) =>
                    b.length - a.length
            );

    for (const alias of keys) {

        const normalizedAlias =
            normalize(alias);

        if (
            normalizedText.includes(
                normalizedAlias
            )
        ) {

            const ingredient =
                aliases[alias];

            if (
                !found.includes(
                    ingredient
                )
            ) {

                found.push(
                    ingredient
                );
            }
        }
    }

    return found;
}


// ========================================
// FIND FOOD
// ========================================

function findFood(text) {

    if (!data) {
        return null;
    }

    const normalizedText =
        normalize(text);

    for (const food of data.foods) {

        const names = [
            food.name,
            ...(food.aliases || [])
        ];

        for (
            const name
            of names
        ) {

            if (
                normalizedText.includes(
                    normalize(name)
                )
            ) {
                return food;
            }
        }
    }

    return null;
}


// ========================================
// FOOD RECOMMENDATIONS
// ========================================

function getRecommendations(
    ingredients
) {

    const results = [];

    for (
        const food
        of data.foods
    ) {

        const matched = [];
        const missing = [];

        for (
            const ingredient
            of food.ingredients
        ) {

            if (
                ingredients.includes(
                    ingredient
                )
            ) {

                matched.push(
                    ingredient
                );

            } else {

                missing.push(
                    ingredient
                );
            }
        }

        if (
            matched.length > 0
        ) {

            const percentage =
                Math.round(
                    (
                        matched.length /
                        food.ingredients.length
                    ) * 100
                );

            results.push({
                food,
                matched,
                missing,
                percentage
            });
        }
    }

    results.sort(
        (a, b) =>
            b.percentage -
            a.percentage
    );

    return results.slice(
        0,
        5
    );
}


// ========================================
// ESCAPE HTML
// ========================================

function escapeHTML(text) {

    const element =
        document.createElement(
            "div"
        );

    element.textContent =
        String(text);

    return element.innerHTML;
}


// ========================================
// FOOD CARDS
// ========================================

function createFoodCards(
    results
) {

    const container =
        document.createElement(
            "div"
        );

    container.className =
        "food-results";

    for (
        const result
        of results
    ) {

        const card =
            document.createElement(
                "div"
            );

        card.className =
            "food-card";

        const missing =
            result.missing.length > 0
                ? "مواد کم: " +
                  result.missing.join("، ")
                : "همه مواد را داری 🎉";

        card.innerHTML = `

            <div class="food-header">

                <span class="food-name">
                    🍽️
                    ${escapeHTML(
                        result.food.name
                    )}
                </span>

                <span class="food-match">
                    ${result.percentage}%
                    تطابق
                </span>

            </div>

            <div class="food-description">
                ${escapeHTML(
                    result.food.description
                )}
            </div>

            <div class="food-meta">

                <span>
                    ⏱️
                    ${escapeHTML(
                        result.food.time
                    )}
                </span>

                <span>
                    📊
                    ${escapeHTML(
                        result.food.difficulty
                    )}
                </span>

                <span>
                    🥕
                    ${escapeHTML(
                        missing
                    )}
                </span>

            </div>
        `;

        container.appendChild(
            card
        );
    }

    return container;
}


// ========================================
// FOOD LIST
// ========================================

function createFoodList() {

    const container =
        document.createElement(
            "div"
        );

    container.className =
        "food-results";

    for (
        const food
        of data.foods
    ) {

        const card =
            document.createElement(
                "div"
            );

        card.className =
            "food-card";

        card.innerHTML = `

            <div class="food-header">

                <span class="food-name">
                    🍽️
                    ${escapeHTML(
                        food.name
                    )}
                </span>

                <span class="food-match">
                    ${escapeHTML(
                        food.time
                    )}
                </span>

            </div>

            <div class="food-description">
                ${escapeHTML(
                    food.description
                )}
            </div>

            <div class="food-meta">

                <span>
                    🥕
                    ${escapeHTML(
                        food.ingredients.join(
                            "، "
                        )
                    )}
                </span>

                <span>
                    📊
                    ${escapeHTML(
                        food.difficulty
                    )}
                </span>

            </div>
        `;

        container.appendChild(
            card
        );
    }

    return container;
}


// ========================================
// FOOD DETAILS
// ========================================

function createFoodDetails(
    food
) {

    const container =
        document.createElement(
            "div"
        );

    container.className =
        "food-results";

    const card =
        document.createElement(
            "div"
        );

    card.className =
        "food-card";

    card.innerHTML = `

        <div class="food-header">

            <span class="food-name">
                🍽️
                ${escapeHTML(
                    food.name
                )}
            </span>

            <span class="food-match">
                ${escapeHTML(
                    food.time
                )}
            </span>

        </div>

        <div class="food-description">
            ${escapeHTML(
                food.description
            )}
        </div>

        <div class="food-meta">

            <span>
                🥕 مواد لازم:
                ${escapeHTML(
                    food.ingredients.join(
                        "، "
                    )
                )}
            </span>

            <span>
                📊
                ${escapeHTML(
                    food.difficulty
                )}
            </span>

        </div>
    `;

    container.appendChild(
        card
    );

    return container;
}


// ========================================
// GENERATE RESPONSE
// ========================================

function generateResponse(
    text
) {

    if (!data) {

        return {
            text:
                "⏳ اطلاعات چت‌بات هنوز آماده نیست."
        };
    }

    const normalized =
        normalize(text);

    const ingredients =
        extractIngredients(text);

    const food =
        findFood(text);


    // Food details

    if (
        food &&
        (
            normalized.includes(
                "درباره"
            ) ||
            normalized.includes(
                "اطلاعات"
            ) ||
            normalized.includes(
                "مواد لازم"
            ) ||
            normalized.includes(
                "طرز تهیه"
            ) ||
            normalized.includes(
                "زمان پخت"
            )
        )
    ) {

        return {

            text:
                `اطلاعات ${food.name} 🍽️`,

            extra:
                createFoodDetails(
                    food
                )
        };
    }


    // Food list

    if (
        normalized.includes(
            "لیست غذا"
        ) ||
        normalized.includes(
            "چه غذاهایی"
        ) ||
        normalized.includes(
            "غذاهات"
        ) ||
        normalized.includes(
            "غذاهای موجود"
        ) ||
        normalized.includes(
            "food list"
        )
    ) {

        return {

            text:
                "غذاهای موجود در پایگاه اطلاعاتی من:",

            extra:
                createFoodList()
        };
    }


    // Ingredients

    if (
        ingredients.length > 0
    ) {

        const results =
            getRecommendations(
                ingredients
            );

        if (
            results.length === 0
        ) {

            return {

                text:
                    `برای ${ingredients.join(
                        "، "
                    )} غذای مناسبی پیدا نکردم.`
            };
        }

        return {

            text:
                `با ${ingredients.join(
                    "، "
                )} این غذاها را پیشنهاد می‌کنم: 🍽️`,

            extra:
                createFoodCards(
                    results
                )
        };
    }


    // Intent

    const intent =
        findIntent(text);

    if (intent) {

        return {

            text:
                randomResponse(
                    intent.responses
                )
        };
    }


    // Unknown

    return {

        text:
            "متوجه منظورت نشدم 🤔\n\nمثلاً بنویس:\n«تخم مرغ و گوجه دارم»"
    };
}


// ========================================
// ADD MESSAGE
// ========================================

function addMessage(
    type,
    text,
    extra = null
) {

    if (welcome) {
        welcome.remove();
    }

    const message =
        document.createElement(
            "div"
        );

    message.className =
        type === "user"
            ? "message user user-message"
            : "message bot bot-message";

    const avatar =
        document.createElement(
            "div"
        );

    avatar.className =
        "message-avatar";

    avatar.textContent =
        type === "user"
            ? "👤"
            : "🤖";

    const body =
        document.createElement(
            "div"
        );

    body.className =
        "message-body";

    const bubble =
        document.createElement(
            "div"
        );

    bubble.className =
        "message-bubble";

    bubble.textContent =
        text;

    const time =
        document.createElement(
            "div"
        );

    time.className =
        "message-time";

    time.textContent =
        new Date().toLocaleTimeString(
            "fa-IR",
            {
                hour: "2-digit",
                minute: "2-digit"
            }
        );

    body.appendChild(
        bubble
    );

    body.appendChild(
        time
    );

    if (extra) {
        body.appendChild(
            extra
        );
    }

    message.appendChild(
        avatar
    );

    message.appendChild(
        body
    );

    messages.appendChild(
        message
    );

    scrollToBottom();
}


// ========================================
// BOT MESSAGE
// ========================================

function addBotMessage(
    text,
    extra = null
) {

    addMessage(
        "bot",
        text,
        extra
    );
}


// ========================================
// SEND MESSAGE
// ========================================

function sendMessage() {

    const text =
        input.value.trim();

    if (!text) {
        return;
    }

    if (!data) {

        showToast(
            "JSON هنوز بارگذاری نشده است."
        );

        return;
    }


    // User message

    addMessage(
        "user",
        text
    );


    // Clear input

    input.value = "";

    input.style.height =
        "42px";


    // Typing

    sendButton.disabled =
        true;

    typing.classList.add(
        "active"
    );

    scrollToBottom();


    // Response

    setTimeout(
        function () {

            typing.classList.remove(
                "active"
            );

            const response =
                generateResponse(
                    text
                );

            addBotMessage(
                response.text,
                response.extra
            );

            sendButton.disabled =
                false;

            input.focus();

        },
        400
    );
}


// ========================================
// SEND BUTTON
// ========================================

sendButton.addEventListener(
    "click",
    function (event) {

        event.preventDefault();

        sendMessage();
    }
);


// ========================================
// ENTER
// ========================================

input.addEventListener(
    "keydown",
    function (event) {

        if (
            event.key === "Enter" &&
            !event.shiftKey
        ) {

            event.preventDefault();

            sendMessage();
        }
    }
);


// ========================================
// AUTO RESIZE
// ========================================

input.addEventListener(
    "input",
    function () {

        input.style.height =
            "42px";

        input.style.height =
            Math.min(
                input.scrollHeight,
                130
            ) + "px";
    }
);


// ========================================
// QUICK BUTTONS
// ========================================

document.addEventListener(
    "click",
    function (event) {

        const button =
            event.target.closest(
                ".quick-button"
            );

        if (!button) {
            return;
        }

        const message =
            button.dataset.message;

        if (!message) {
            return;
        }

        input.value =
            message;

        sendMessage();
    }
);


// ========================================
// CLEAR CHAT
// ========================================

clearButton.addEventListener(
    "click",
    function () {

        messages.innerHTML = `

            <div
                id="welcome"
                class="welcome"
            >

                <div class="welcome-icon">
                    🍳
                </div>

                <h2>
                    سلام! من FoodBot هستم 👋
                </h2>

                <p>
                    مواد اولیه‌ای که داری را بنویس
                    تا بر اساس اطلاعات موجود در
                    <b>intent.json</b>
                    غذاهای مناسب را پیشنهاد بدهم.
                </p>

                <div class="quick-actions">

                    <button
                        type="button"
                        class="quick-button"
                        data-message="تخم مرغ و گوجه دارم"
                    >
                        🥚 تخم مرغ و گوجه
                    </button>

                    <button
                        type="button"
                        class="quick-button"
                        data-message="عدس و پیاز دارم"
                    >
                        🫘 عدس و پیاز
                    </button>

                    <button
                        type="button"
                        class="quick-button"
                        data-message="چه غذاهایی داری؟"
                    >
                        🍽️ لیست غذاها
                    </button>

                    <button
                        type="button"
                        class="quick-button"
                        data-message="راهنما"
                    >
                        ❓ راهنما
                    </button>

                </div>

            </div>
        `;

        input.focus();

        showToast(
            "گفتگو پاک شد"
        );
    }
);


// ========================================
// SCROLL
// ========================================

function scrollToBottom() {

    setTimeout(
        function () {

            messages.scrollTop =
                messages.scrollHeight;

        },
        20
    );
}


// ========================================
// TOAST
// ========================================

function showToast(
    message
) {

    toast.textContent =
        message;

    toast.classList.add(
        "show"
    );

    setTimeout(
        function () {

            toast.classList.remove(
                "show"
            );

        },
        2500
    );
}


// ========================================
// START
// ========================================

input.focus();

loadJSON();