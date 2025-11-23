document.addEventListener('DOMContentLoaded', async () => {
    // Dynamically import the chatbot module so the page can still load if the module fails
    let chatbot;
    try {
        const mod = await import('./chatbot/chatbot.js');
        chatbot = new mod.default();
    } catch (err) {
        console.error('Failed to load chatbot module:', err);
        // Provide a minimal fallback so users can still interact with the UI
        chatbot = {
            getResponse: async (input) => {
                return "Sorry, the assistant is currently unavailable. Try again later.";
            }
        };
    }
    const userInput = document.getElementById('user-input');
    const sendButton = document.getElementById('send-button');
    const chatWindow = document.getElementById('messages');
    const clearButton = document.getElementById('clear-history');

    // Show welcome message on load
    function displayBotMessage(message) {
        const botMessage = document.createElement('div');
        botMessage.className = 'bot-message';
        botMessage.textContent = message;
        chatWindow.appendChild(botMessage);
        chatWindow.scrollTop = chatWindow.scrollHeight;
        saveMessage({ sender: 'bot', text: message });
    }

    // Display a typing indicator (small bubble) while bot is 'typing'
    function showBotTyping() {
        // avoid duplicate typing indicators
        if (document.getElementById('bot-typing')) return;
        const typing = document.createElement('div');
        typing.id = 'bot-typing';
        typing.className = 'bot-typing';
        typing.textContent = '...';
        chatWindow.appendChild(typing);
        chatWindow.scrollTop = chatWindow.scrollHeight;
    }

    function hideBotTyping() {
        const el = document.getElementById('bot-typing');
        if (el) el.remove();
    }

    // Stream bot message characters to create a realtime typing effect
    // Returns a promise that resolves when streaming completes
    function displayBotMessageStreaming(message, speed = 20) {
        return new Promise((resolve) => {
            hideBotTyping();
            const botMessage = document.createElement('div');
            botMessage.className = 'bot-message';
            chatWindow.appendChild(botMessage);
            chatWindow.scrollTop = chatWindow.scrollHeight;
            let i = 0;
            const interval = setInterval(() => {
                botMessage.textContent += message.charAt(i);
                i += 1;
                chatWindow.scrollTop = chatWindow.scrollHeight;
                if (i >= message.length) {
                    clearInterval(interval);
                    saveMessage({ sender: 'bot', text: message });
                    resolve();
                }
            }, speed);
        });
    }

    // Defensive checks: ensure essential DOM elements exist before wiring handlers
    if (!userInput || !chatWindow) {
        console.error('Chat UI missing required elements: userInput or chatWindow not found.');
        return;
    }

    if (sendButton) {
        sendButton.addEventListener('click', async () => {
            const inputText = userInput.value;
            if (inputText.trim() === '') return;
            // disable button to avoid double sends while processing
            sendButton.disabled = true;
            displayUserMessage(inputText);
            await handleUserInput(inputText);
            userInput.value = '';
            sendButton.disabled = false;
            userInput.focus();
        });
    }

    // Use keydown which is more reliable for detecting Enter
    userInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (sendButton) sendButton.click();
        }
    });

    function displayUserMessage(message) {
        const userMessage = document.createElement('div');
        userMessage.className = 'user-message';
        userMessage.textContent = message;
        chatWindow.appendChild(userMessage);
        chatWindow.scrollTop = chatWindow.scrollHeight;
        saveMessage({ sender: 'user', text: message });
    }

    async function handleUserInput(input) {
        try {
            // show typing indicator while waiting for a response
            showBotTyping();
            const response = await chatbot.getResponse(input);
            // hide typing indicator and stream the response
            hideBotTyping();
            // ensure send button is disabled while streaming
            if (sendButton) sendButton.disabled = true;
            await displayBotMessageStreaming(response);
            if (sendButton) sendButton.disabled = false;
        } catch (err) {
            console.error('Chatbot error:', err);
            hideBotTyping();
            displayBotMessage("Sorry, I'm having trouble answering right now.");
        }
    }

    // --- Chat history persistence (localStorage) ---
    const STORAGE_KEY = 'genfly_chat_history_v1';

    function loadHistory() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return [];
            const msgs = JSON.parse(raw);
            if (!Array.isArray(msgs)) return [];
            return msgs;
        } catch (e) {
            console.error('Failed to load chat history', e);
            return [];
        }
    }

    function saveHistory(messages) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
        } catch (e) {
            console.error('Failed to save chat history', e);
        }
    }

    function getSavedMessagesContainer() {
        return loadHistory();
    }

    function saveMessage(message) {
        const msgs = loadHistory();
        msgs.push(message);
        saveHistory(msgs);
    }

    function renderHistory() {
        const msgs = getSavedMessagesContainer();
        if (!msgs || msgs.length === 0) return false;
        // Clear current messages then render saved ones
        chatWindow.innerHTML = '';
        msgs.forEach((m) => {
            if (m.sender === 'user') {
                const userMessage = document.createElement('div');
                userMessage.className = 'user-message';
                userMessage.textContent = m.text;
                chatWindow.appendChild(userMessage);
            } else {
                const botMessage = document.createElement('div');
                botMessage.className = 'bot-message';
                botMessage.textContent = m.text;
                chatWindow.appendChild(botMessage);
            }
        });
        chatWindow.scrollTop = chatWindow.scrollHeight;
        return true;
    }

    // Clear history button (if present)
    if (clearButton) {
        clearButton.addEventListener('click', () => {
            localStorage.removeItem(STORAGE_KEY);
            chatWindow.innerHTML = '';
            // show welcome message again
            displayBotMessage("Hi, I'm your GenFly assistant. How may I help you?");
        });
    }

    // Render saved history; if none, show the welcome message once
    const hadHistory = renderHistory();
    if (!hadHistory) {
        displayBotMessage("Hi, I'm your GenFly assistant. How may I help you?");
    }
});