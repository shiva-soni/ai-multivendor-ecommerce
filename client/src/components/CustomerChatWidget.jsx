
import { useEffect, useRef, useState } from "react";
import { apiRequest } from "../services/api";
import "./CustomerChatWidget.css";

export default function CustomerChatWidget({ token }) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hi! Welcome to ShopSmart AI. 👋 How can I help you today?"
    }
  ]);

  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth"
    });
  }, [messages, isOpen]);

  async function handleSubmit(event) {
    event.preventDefault();

    const userMessage = input.trim();

    if (!userMessage || sending) return;

    // Show customer's message immediately.
    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        text: userMessage
      }
    ]);

    setInput("");
    setSending(true);

    try {
      const data = await apiRequest(
        "/ai/customer-chat",
        {
          method: "POST",
          body: JSON.stringify({
            message: userMessage
          })
        },
        token
      );

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          text: data.reply || "Sorry, I could not understand that."
        }
      ]);

    } catch (error) {
      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          text:
            error.message ||
            "Sorry, something went wrong. Please try again."
        }
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="customer-chat-widget">

      {isOpen && (
        <section
          className="customer-chat-panel"
          aria-label="ShopSmart AI customer support"
        >
          <header className="customer-chat-header">
            <div className="customer-chat-brand">
              <div className="customer-chat-avatar">
                ✦
              </div>

              <div>
                <h3>ShopSmart AI</h3>
                <span>
                  <i className="customer-chat-online-dot" />
                  Customer Support
                </span>
              </div>
            </div>

            <button
              type="button"
              className="customer-chat-close"
              onClick={() => setIsOpen(false)}
              aria-label="Close chatbot"
            >
              ×
            </button>
          </header>

          <div className="customer-chat-messages">
            <div className="customer-chat-welcome">
              Ask me about products, shopping, COD or your orders.
            </div>

            {messages.map((message, index) => (
              <div
                key={index}
                className={`customer-chat-message ${
                  message.role === "user"
                    ? "customer-chat-user"
                    : "customer-chat-bot"
                }`}
              >
                {message.role === "assistant" && (
                  <span className="customer-chat-message-icon">
                    ✦
                  </span>
                )}

                <p>{message.text}</p>
              </div>
            ))}

            {sending && (
              <div className="customer-chat-message customer-chat-bot">
                <span className="customer-chat-message-icon">
                  ✦
                </span>
                <p className="customer-chat-typing">
                  Typing...
                </p>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          <form
            className="customer-chat-form"
            onSubmit={handleSubmit}
          >
            <input
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask your question..."
              maxLength={500}
              disabled={sending}
              aria-label="Type your message"
            />

            <button
              type="submit"
              disabled={!input.trim() || sending}
              aria-label="Send message"
            >
              ➤
            </button>
          </form>

          <div className="customer-chat-footer">
            Powered by ShopSmart AI
          </div>
        </section>
      )}

      <button
        type="button"
        className="customer-chat-toggle"
        onClick={() => setIsOpen((previous) => !previous)}
        aria-label={isOpen ? "Close support chat" : "Open support chat"}
      >
        {isOpen ? "×" : "☏"}
      </button>

    </div>
  );
}
