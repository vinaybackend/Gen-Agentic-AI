import { useEffect, useRef, useState } from "react";
import DOMPurify from "dompurify";
import { marked } from "marked";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  Menu,
  MessageCircle,
  Plus,
  Send,
  Sparkles,
  ClipboardCheck,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

const STORAGE_KEY = "orbit-learning-assistant-conversations";
const REQUEST_TIMEOUT_MS = 90000;
const levels = ["Beginner", "Intermediate", "Advanced"];
marked.setOptions({ breaks: true, gfm: true });

function createId() {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function createConversation() {
  return {
    id: createId(),
    title: "New conversation",
    updatedAt: Date.now(),
    messages: [{ id: createId(), role: "assistant", content: "Hi, I’m Jeery. What are you learning today?" }],
  };
}

function readConversations() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    const conversations = Array.isArray(stored) ? stored.filter((item) =>
      item && typeof item.id === "string" && Array.isArray(item.messages)
    ) : [];
    conversations.forEach((conversation) => conversation.messages.forEach((message) => {
      if (!message.id) message.id = createId();
      if (message.content?.startsWith("Hi, I’m Orbit.") || message.content?.startsWith("Hi, I’m Lazeo.")) {
        message.content = "Hi, I’m Jeery. What are you learning today?";
      }
    }));
    return { conversations, error: "" };
  } catch {
    return { conversations: [], error: "Saved conversations couldn't be read. You can still start a new one." };
  }
}

function Markdown({ content }) {
  return <div className="message-text" dangerouslySetInnerHTML={{
    __html: DOMPurify.sanitize(marked.parse(content || "")),
  }} />;
}

function UserSelect({ value, onValueChange, label, id, compact = false }) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger id={id} aria-label={label} className={compact ? "composer-level-trigger" : "form-select-trigger"}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {levels.map((level) => <SelectItem key={level} value={level}>{level}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

function Field({ label, required, children, className = "" }) {
  return (
    <label className={`field ${className}`}>
      <span>{label} {required && <b>*</b>}</span>
      {children}
    </label>
  );
}

function ErrorNotice({ message }) {
  if (!message) return null;
  return (
    <Alert variant="destructive" className="notice" role="alert">
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}

function PageHeading({ eyebrow, children, description, className = "" }) {
  return (
    <div className={`tool-heading ${className}`}>
      <div className="eyebrow"><span className="eyebrow-line" />{eyebrow}</div>
      <h1>{children}</h1>
      <p>{description}</p>
    </div>
  );
}

function LearningFormCard({ icon: Icon, title, description, quiz = false, children, onSubmit, buttonText, loadingText, loading }) {
  return (
    <Card className="form-card">
      <CardHeader className="form-card-top">
        <div className={`form-icon ${quiz ? "quiz-icon" : ""}`}><Icon size={19} /></div>
        <div className="form-title-block">
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        <Badge variant="outline" className="ai-badge"><Sparkles size={13} /> AI powered</Badge>
      </CardHeader>
      <form onSubmit={onSubmit}>
        <CardContent className="form-grid">{children}</CardContent>
        <CardFooter className="form-submit">
          <span>{quiz ? "Answers and explanations included" : "Usually ready in a few seconds"}</span>
          <Button type="submit" className="primary-button" disabled={loading}>
            {loading && <span className="spinner" aria-hidden="true" />}
            <span>{loading ? loadingText : buttonText}</span>
            {!loading && <ArrowUpRight data-icon="inline-end" />}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

export function App() {
  const [initial] = useState(readConversations);
  const [seedConversation] = useState(() => initial.conversations.length ? null : createConversation());
  const [conversations, setConversations] = useState(() => initial.conversations.length ? initial.conversations : [seedConversation]);
  const [activeConversationId, setActiveConversationId] = useState(() =>
    initial.conversations[0]?.id ?? seedConversation.id
  );
  const [page, setPage] = useState("chat");
  const [sending, setSending] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatLevel, setChatLevel] = useState("Beginner");
  const [technology, setTechnology] = useState("");
  const [streaming, setStreaming] = useState(true);
  const [notice, setNotice] = useState(initial.error);
  const [studyPlan, setStudyPlan] = useState(null);
  const [studyLoading, setStudyLoading] = useState(false);
  const [quiz, setQuiz] = useState(null);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizQuestionIndex, setQuizQuestionIndex] = useState(0);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizLevel, setQuizLevel] = useState("Beginner");
  const [studyLevel, setStudyLevel] = useState("Beginner");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const busyRef = useRef(false);
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);

  const activeConversation = conversations.find((item) => item.id === activeConversationId) ?? conversations[0];
  const validInputLength = chatInput.trim().length;
  const inputValid = validInputLength >= 5 && validInputLength <= 10000;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
    } catch {
      setNotice("Your browser couldn't save this conversation. Check its storage settings.");
    }
  }, [conversations]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [activeConversation?.messages]);

  useEffect(() => {
    const handleShortcut = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        startConversation();
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  });

  function updateMessage(conversationId, messageId, update) {
    setConversations((items) => items.map((conversation) => conversation.id !== conversationId ? conversation : ({
      ...conversation,
      updatedAt: Date.now(),
      messages: conversation.messages.map((message) =>
        message.id === messageId ? { ...message, ...update } : message
      ),
    })));
  }

  function startConversation() {
    const conversation = createConversation();
    setConversations((items) => [conversation, ...items]);
    setActiveConversationId(conversation.id);
    setPage("chat");
    setChatInput("");
    setNotice("");
    setStudyPlan(null);
    setQuiz(null);
    setQuizSubmitted(false);
    setSidebarOpen(false);
  }

  async function fetchWithTimeout(url, options) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal });
      return { response, cleanup: () => clearTimeout(timeout) };
    } catch (error) {
      clearTimeout(timeout);
      throw error;
    }
  }

  function userFacingError(error) {
    if (error?.name === "AbortError") return "This is taking longer than expected. Please try again.";
    if (error?.status === 400 || error?.status === 422) return "Please check your answers and try again.";
    if (error?.status === 429) return "The assistant is busy right now. Wait a moment, then try again.";
    if (error?.status === 408 || error?.status === 504) return "This is taking longer than expected. Please try again.";
    if (error?.retryable) return "We couldn't complete that just now. Please try again.";
    if (error instanceof TypeError || !error?.status) return "We couldn't reach the learning assistant. Check your connection and try again.";
    return "We couldn't complete that just now. Please try again.";
  }

  function mayRetry(error) {
    return error?.name === "AbortError" || error instanceof TypeError || error?.retryable ||
      !error?.status || error.status === 408 || error.status === 429 || error.status >= 500;
  }

  async function postJson(path, payload) {
    const { response, cleanup } = await fetchWithTimeout(path, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    });
    try {
      if (!response.ok) {
        const error = new Error("Request failed");
        error.status = response.status;
        throw error;
      }
      return await response.json();
    } catch (error) {
      if (error.status) throw error;
      const invalid = new Error("Invalid response");
      invalid.status = 200;
      throw invalid;
    } finally {
      cleanup();
    }
  }

  async function consumeStream(payload, conversationId, assistantId) {
    const { response, cleanup } = await fetchWithTimeout("/api/v1/tutor/ask/stream", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
      body: JSON.stringify(payload),
    });
    let reader;
    try {
      if (!response.ok) {
        const error = new Error("Request failed");
        error.status = response.status;
        throw error;
      }
      if (!response.body) {
        const error = new Error("Streaming unavailable");
        error.retryable = true;
        throw error;
      }
      reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let responseText = "";
      const consume = (block) => {
        const data = block.split(/\r?\n/).filter((line) => line.startsWith("data:"))
          .map((line) => line.slice(5).replace(/^ /, "")).join("\n");
        if (!data) return;
        let event;
        try {
          event = JSON.parse(data);
        } catch {
          const error = new Error("Invalid stream event");
          error.retryable = true;
          throw error;
        }
        if (typeof event === "string") {
          responseText += event;
        } else if (String(event.type || "").toUpperCase() === "ERROR") {
          const error = new Error("Stream interrupted");
          error.retryable = true;
          throw error;
        } else if (String(event.type || "").toUpperCase() === "CONTENT") {
          responseText += event.content || "";
        }
        updateMessage(conversationId, assistantId, { content: responseText });
      };

      while (true) {
        const { value, done } = await reader.read();
        buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
        const blocks = buffer.split(/\r?\n\r?\n/);
        buffer = blocks.pop() || "";
        blocks.forEach(consume);
        if (done) break;
      }
      if (buffer.trim()) consume(buffer);
      if (!responseText.trim()) {
        const error = new Error("Empty stream");
        error.retryable = true;
        throw error;
      }
      return responseText;
    } catch (error) {
      if (reader) await reader.cancel(error).catch(() => {});
      throw error;
    } finally {
      cleanup();
    }
  }

  async function runTutorTurn(conversation, userMessage, assistantMessage) {
    if (busyRef.current) return;
    busyRef.current = true;
    setSending(true);
    setNotice("");
    updateMessage(conversation.id, assistantMessage.id, {
      content: "",
      pending: true,
      error: false,
      retryable: false,
    });
    const options = userMessage.requestOptions || {};
    const payload = {
      message: userMessage.content,
      level: options.level || "Beginner",
      technology: options.technology || "",
      conversationId: conversation.id,
    };
    try {
      if (options.useStreaming) {
        await consumeStream(payload, conversation.id, assistantMessage.id);
      } else {
        const result = await postJson("/api/v1/tutor/ask", payload);
        updateMessage(conversation.id, assistantMessage.id, {
          content: result.response ?? "The assistant returned an empty response.",
        });
      }
    } catch (error) {
      const safeMessage = userFacingError(error);
      setConversations((items) => items.map((item) => item.id !== conversation.id ? item : ({
        ...item,
        messages: item.messages.map((message) => message.id !== assistantMessage.id ? message : ({
          ...message,
          content: message.content.trim() ? `${message.content}\n\n---\n\n${safeMessage}` : safeMessage,
          error: true,
          retryable: mayRetry(error),
        })),
      })));
    } finally {
      updateMessage(conversation.id, assistantMessage.id, { pending: false });
      busyRef.current = false;
      setSending(false);
      if (activeConversationId === conversation.id) inputRef.current?.focus();
    }
  }

  function submitChat(event) {
    event.preventDefault();
    if (busyRef.current) return;
    const message = chatInput.trim();
    if (message.length < 5 || message.length > 10000) {
      setNotice(message.length > 10000
        ? "Please keep your question under 10,000 characters."
        : "Please enter a question with at least 5 characters.");
      return;
    }
    const conversation = activeConversation;
    if (!conversation) {
      setNotice("Select or create a conversation before sending a question.");
      return;
    }
    const userMessage = {
      id: createId(),
      role: "user",
      content: message,
      requestOptions: { level: chatLevel, technology: technology.trim(), useStreaming: streaming },
    };
    const assistantMessage = { id: createId(), role: "assistant", content: "", pending: true };
    setConversations((items) => items.map((item) => item.id !== conversation.id ? item : ({
      ...item,
      title: item.title === "New conversation" ? (message.length > 30 ? `${message.slice(0, 29)}…` : message) : item.title,
      updatedAt: Date.now(),
      messages: [...item.messages, userMessage, assistantMessage],
    })));
    setChatInput("");
    runTutorTurn(conversation, userMessage, assistantMessage);
  }

  function retryMessage(conversationId, assistantId) {
    if (busyRef.current) return;
    const conversation = conversations.find((item) => item.id === conversationId);
    const index = conversation?.messages.findIndex((message) => message.id === assistantId) ?? -1;
    const assistant = conversation?.messages[index];
    const user = conversation?.messages[index - 1];
    if (!conversation || assistant?.role !== "assistant" || user?.role !== "user" || !user.requestOptions) {
      setNotice("This response can't be retried. Please send your question again.");
      return;
    }
    setActiveConversationId(conversation.id);
    setPage("chat");
    runTutorTurn(conversation, user, assistant);
  }

  async function submitStudyPlan(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const payload = Object.fromEntries(data.entries());
    payload.duration = Number(payload.duration);
    payload.level = studyLevel;
    payload.conversationId = activeConversationId;
    setStudyLoading(true);
    setNotice("");
    try {
      setStudyPlan(await postJson("/api/v1/tutor/study-plan", payload));
    } catch (error) {
      setNotice(userFacingError(error));
    } finally {
      setStudyLoading(false);
    }
  }

  async function submitQuiz(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const payload = Object.fromEntries(new FormData(form).entries());
    payload.questionCount = Number(payload.questionCount);
    payload.level = quizLevel;
    payload.conversationId = activeConversationId;
    setQuizLoading(true);
    setNotice("");
    try {
      const result = await postJson("/api/v1/tutor/quiz", payload);
      if (!Array.isArray(result.questions) || !result.questions.length ||
          result.questions.some((question) => !Array.isArray(question.options) ||
            !question.options.length || !String(question.correctAnswer ?? "").trim())) {
        throw new Error("Invalid quiz response");
      }
      setQuiz(result);
      setQuizAnswers({});
      setQuizQuestionIndex(0);
      setQuizSubmitted(false);
    } catch (error) {
      setNotice(userFacingError(error));
    } finally {
      setQuizLoading(false);
    }
  }

  function correctOption(question) {
    const answer = String(question.correctAnswer ?? "").trim().toLowerCase();
    return (question.options ?? []).find((option) =>
      String(option.id ?? "").trim().toLowerCase() === answer ||
      String(option.text ?? "").trim().toLowerCase() === answer
    );
  }

  function optionValue(option, index) {
    return String(option.id || option.text || index);
  }

  function renderQuizResults() {
    const questions = quiz.questions ?? [];
    const correctCount = questions.reduce((count, question, index) => {
      const correct = correctOption(question);
      const selected = question.options?.find((option, optionIndex) =>
        quizAnswers[index] === optionValue(option, optionIndex)
      );
      return count + (correct && selected === correct ? 1 : 0);
    }, 0);
    const percent = questions.length ? Math.round((correctCount / questions.length) * 100) : 0;
    return (
      <>
        <Card className="score-card">
          <div className="score-ring" style={{ "--score": `${percent * 3.6}deg` }}>
            <div><strong>{percent}%</strong><span>PRACTICE</span></div>
          </div>
          <div>
            <div className="eyebrow"><span className="eyebrow-line" /> QUIZ COMPLETE</div>
            <h2>{correctCount === questions.length ? "Perfectly done!" : correctCount > 0 ? "Nice work. Keep going." : "Good start. Keep practicing."}</h2>
            <p>You got <strong>{correctCount} out of {questions.length}</strong> correct. Review the explanations below to help it stick.</p>
          </div>
        </Card>
        <div className="question-list results-list">
          {questions.map((question, index) => {
            const correct = correctOption(question);
            const selected = question.options?.find((option, optionIndex) =>
              quizAnswers[index] === optionValue(option, optionIndex)
            );
            const isCorrect = !!correct && selected === correct;
            return (
              <Card key={question.id || index} className={`question-card result-card ${isCorrect ? "is-correct" : "is-wrong"}`}>
                <div className="result-question">
                  <span className="question-index">{String(index + 1).padStart(2, "0")}</span>
                  <span>{question.question}</span>
                  <Badge variant={isCorrect ? "secondary" : "outline"} className="result-mark">{isCorrect ? "Correct" : "Review"}</Badge>
                </div>
                <div className="result-answers">
                  <p><span>Your answer</span>{selected?.text || "No answer"}</p>
                  {!isCorrect && <p><span>Correct answer</span>{correct?.text || question.correctAnswer || "Not provided"}</p>}
                  <p className="explanation">{question.explanation || "Review this concept and try another quiz to reinforce it."}</p>
                </div>
              </Card>
            );
          })}
        </div>
      </>
    );
  }

  function renderQuizQuestions() {
    const question = quiz.questions[quizQuestionIndex];
    const options = question.options ?? [];
    const selectedValue = quizAnswers[quizQuestionIndex];
    const selected = options.find((option, optionIndex) => optionValue(option, optionIndex) === selectedValue);
    const correct = correctOption(question);
    const isCorrect = !!correct && selected === correct;
    const allAnswered = Object.keys(quizAnswers).length === quiz.questions.length;
    return (
      <>
        <div className="quiz-progress">
          <div className="quiz-progress-label">
            <span>Question {quizQuestionIndex + 1} of {quiz.questions.length}</span>
            <span>{Object.keys(quizAnswers).length} answered</span>
          </div>
          <div className="quiz-progress-track" role="progressbar" aria-label="Quiz progress" aria-valuemin={0} aria-valuemax={quiz.questions.length} aria-valuenow={quizQuestionIndex + 1}>
            <span style={{ width: `${((quizQuestionIndex + 1) / quiz.questions.length) * 100}%` }} />
          </div>
        </div>
        <div className="question-list">
          <fieldset className="question-card" key={question.id || quizQuestionIndex}>
            <legend><span className="question-index">{String(quizQuestionIndex + 1).padStart(2, "0")}</span><span>{question.question}</span></legend>
            <div className="answer-options">
              {options.map((option, optionIndex) => {
                const value = optionValue(option, optionIndex);
                return (
                  <label className="answer-option" key={value}>
                    <input
                      type="radio"
                      name={`question-${quizQuestionIndex}`}
                      value={value}
                      checked={selectedValue === value}
                      onChange={() => setQuizAnswers((answers) => ({ ...answers, [quizQuestionIndex]: value }))}
                    />
                    <span className="radio-dot" />
                    <span>{option.text || option.id || `Option ${optionIndex + 1}`}</span>
                  </label>
                );
              })}
            </div>
            {selected && (
              <div className={`answer-feedback ${correct ? (isCorrect ? "is-correct" : "is-incorrect") : "is-unavailable"}`} role="status" aria-live="polite">
                <strong>{correct ? (isCorrect ? "Correct!" : "Not quite.") : "Answer key unavailable."}</strong>
                {correct && <span>Correct answer: {correct.text || correct.id}</span>}
                <p>{question.explanation || "Keep practicing to reinforce this concept."}</p>
              </div>
            )}
          </fieldset>
        </div>
        <div className="quiz-navigation">
          <Button variant="outline" className="quiz-nav-button" disabled={quizQuestionIndex === 0} onClick={() => setQuizQuestionIndex((index) => index - 1)}>
            Previous
          </Button>
          {quizQuestionIndex < quiz.questions.length - 1 ? (
            <Button className="primary-button quiz-nav-button" disabled={!selected} onClick={() => setQuizQuestionIndex((index) => index + 1)}>
              Next question <ArrowUpRight data-icon="inline-end" />
            </Button>
          ) : (
            <Button className="primary-button quiz-nav-button" disabled={!allAnswered} onClick={() => setQuizSubmitted(true)}>
              See my results <ArrowUpRight data-icon="inline-end" />
            </Button>
          )}
        </div>
      </>
    );
  }

  const conversationsSorted = [...conversations].sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`} id="sidebar">
        <div className="brand">
          <img className="avatar brand-avatar" src="/jeery-avatar.svg" alt="Jeery, AI assistant" />
          <span>AI Learning Assistant</span>
        </div>
        <Button variant="outline" className="new-chat" onClick={startConversation}>
          <Plus data-icon="inline-start" /><span>New conversation</span><kbd>⌘ K</kbd>
        </Button>
        <div className="sidebar-label">YOUR SPACE <Badge variant="secondary">{conversations.length}</Badge></div>
        <div className="conversation-list">
          {conversationsSorted.map((conversation) => (
            <Button
              variant="ghost"
              key={conversation.id}
              data-conversation-id={conversation.id}
              className={`conversation-item ${conversation.id === activeConversation?.id ? "selected" : ""}`}
              onClick={() => {
                setActiveConversationId(conversation.id);
                setPage("chat");
                setSidebarOpen(false);
              }}
              title={conversation.title}
            >
              <MessageCircle size={15} /><span>{conversation.title}</span>
            </Button>
          ))}
        </div>
        <div className="sidebar-bottom">
          <div className="online-dot" />
          <div><strong>Jeery is ready</strong><span>Here whenever you need it</span></div>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <Button variant="ghost" size="icon" className="mobile-menu" aria-label="Open conversations" onClick={() => setSidebarOpen((open) => !open)}>
            <Menu />
          </Button>
          <div className="breadcrumb">
            <span>AI Learning Assistant</span><span className="crumb-slash">/</span>
            <strong>{page === "chat" ? activeConversation?.title ?? "Chat" : page === "study" ? "Study plan" : "Quiz"}</strong>
          </div>
          <div className="topbar-right">
            <div className="bot-identity"><img className="avatar" src="/jeery-avatar.svg" alt="Jeery, AI assistant" /><span>Jeery</span></div>
          </div>
        </header>
        <ErrorNotice message={notice} />
        <nav className="tabs" aria-label="Learning tools">
          <Button variant="ghost" className={`tab ${page === "chat" ? "active" : ""}`} data-page="chat" onClick={() => { setPage("chat"); setNotice(""); }}>
            <MessageCircle size={16} /> Chat
          </Button>
          <Button variant="ghost" className={`tab ${page === "study" ? "active" : ""}`} data-page="study" onClick={() => { setPage("study"); setNotice(""); }}>
            <BookOpen size={16} /> Study plan
          </Button>
          <Button variant="ghost" className={`tab ${page === "quiz" ? "active" : ""}`} data-page="quiz" onClick={() => { setPage("quiz"); setNotice(""); }}>
            <ClipboardCheck size={16} /> Quiz
          </Button>
        </nav>

        <section className={`view ${page === "chat" ? "" : "hidden"}`}>
          <div className="chat-scroll">
            <div className="chat-inner">
              <div className="chat-heading">
                <div className="eyebrow"><span className="eyebrow-line" /> YOUR LEARNING COMPANION</div>
                <h1>Curiosity looks good<br />on you<span className="heading-period">.</span></h1>
                <p>Ask anything. We’ll figure it out together.</p>
              </div>
              <div className="messages" aria-live="polite" aria-busy={sending}>
                {(activeConversation?.messages ?? []).map((message, index) => {
                  const previous = activeConversation.messages[index - 1];
                  return (
                    <article
                      className={`message-row ${message.role === "user" ? "user-row" : "assistant-row"} ${message.error ? "error-row" : ""}`}
                      data-message-id={message.id}
                      key={message.id}
                    >
                      {message.role === "assistant" && <img className={`assistant-mark ${message.error ? "assistant-mark-error" : ""}`} src="/jeery-avatar.svg" alt="" />}
                      <div className="message-body">
                        <div className="message-content">
                          <div className="message-meta">
                            <span>{message.role === "user" ? "You" : "Jeery"}</span>
                            {index === 0 && message.role === "assistant" && <><span className="meta-dot">·</span><span className="muted">Ready to help</span></>}
                          </div>
                          {message.pending && !message.content
                            ? <div className="message-text"><span className="typing-dots" role="status" aria-label="Jeery is thinking"><i /><i /><i /></span><span className="sr-only">Jeery is thinking</span></div>
                            : message.role === "assistant"
                              ? <Markdown content={message.content} />
                              : <div className="message-text">{message.content}</div>}
                          {message.retryable && previous?.role === "user" && (
                            <Button className="retry-button" variant="outline" size="sm" onClick={() => retryMessage(activeConversation.id, message.id)}>Try again</Button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
                <div ref={chatEndRef} />
              </div>
            </div>
          </div>
          <div className="composer-wrap">
            <form className="composer" onSubmit={submitChat}>
              <Textarea
                id="chat-input"
                ref={inputRef}
                rows={1}
                maxLength={10001}
                placeholder="Ask a question, explore an idea..."
                aria-label="Your question"
                required
                value={chatInput}
                disabled={sending}
                onChange={(event) => setChatInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
                    event.preventDefault();
                    event.currentTarget.form.requestSubmit();
                  }
                }}
              />
              <div className="composer-footer">
                <div className="composer-tools">
                  <UserSelect id="chat-level" label="Your experience level" value={chatLevel} onValueChange={setChatLevel} compact />
                  <Separator orientation="vertical" className="tool-divider" />
                  <Input
                    id="chat-technology"
                    className="technology-input"
                    maxLength={80}
                    placeholder="Technology (optional)"
                    aria-label="Technology (optional)"
                    value={technology}
                    onChange={(event) => setTechnology(event.target.value)}
                  />
                </div>
                <div className="composer-actions">
                  <label className={`stream-toggle ${streaming ? "stream-on" : "stream-off"}`} htmlFor="stream-toggle">
                    <span className="stream-label">Live</span>
                    <Switch id="stream-toggle" aria-label={`Live streaming ${streaming ? "on" : "off"}`} checked={streaming} onCheckedChange={setStreaming} disabled={sending} />
                    <span className="stream-state">{streaming ? "ON" : "OFF"}</span>
                  </label>
                  <Button type="submit" className="send-button" size="icon" aria-label="Send message" disabled={sending || !inputValid}>
                    {sending ? <span className="spinner" /> : <Send size={17} />}
                  </Button>
                </div>
              </div>
            </form>
            <div className="composer-caption">Jeery can make mistakes. Use your judgment and keep exploring.</div>
          </div>
        </section>

        <section className={`view tool-view ${page === "study" ? "" : "hidden"}`}>
          {studyPlan ? (
            <>
              <div className="plan-result-actions">
                <span>Your study plan is ready</span>
                <Button className="primary-button plan-new-button" onClick={() => setStudyPlan(null)}>
                  <Plus data-icon="inline-start" /> Create another plan
                </Button>
              </div>
              <PageHeading eyebrow="A PLAN MADE FOR YOU" description={studyPlan.description}>
                {studyPlan.title}
              </PageHeading>
              <div className="days-grid">
                {(studyPlan.days ?? []).map((day) => (
                  <Card className="day-card" key={day.day}>
                    <div className="day-number">DAY {day.day}</div>
                    <CardHeader className="day-card-heading"><CardTitle>{day.title}</CardTitle></CardHeader>
                    <CardContent className="day-card-content">
                      <div className="day-section-label">FOCUS</div>
                      <div className="tag-list">{(day.topics ?? []).map((topic) => <Badge variant="secondary" className="topic-tag" key={topic}>{topic}</Badge>)}</div>
                      <div className="day-section-label">TO DO</div>
                      <ul className="task-list">{(day.tasks ?? []).map((task) => <li key={task}><Check size={15} /><span>{task}</span></li>)}</ul>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          ) : (
            <>
              <PageHeading eyebrow="STUDY WITH INTENTION" description="Tell us what you want to learn. We’ll map out a plan that fits your time and level.">
                A little structure.<br />A lot of progress<span className="heading-period">.</span>
              </PageHeading>
              <LearningFormCard
                icon={BookOpen}
                title="Build your study plan"
                description="Personalized to your goals and schedule"
                buttonText="Generate my plan"
                loadingText="Building your plan..."
                loading={studyLoading}
                onSubmit={submitStudyPlan}
              >
                <Field label="What do you want to learn?" required className="full-field">
                  <Input name="topic" placeholder="e.g. Spring Boot microservices" required maxLength={160} />
                </Field>
                <Field label="Your experience level" required>
                  <UserSelect label="Your experience level" value={studyLevel} onValueChange={setStudyLevel} />
                </Field>
                <Field label="Duration in days" required>
                  <Input name="duration" type="number" min="1" max="30" defaultValue="7" required />
                </Field>
                <Field label="Technology or tools"><Input name="technology" placeholder="e.g. Java, IntelliJ" maxLength={120} /></Field>
                <Field label="Daily study time"><Input name="dailyStudyTime" placeholder="e.g. 1 hour a day" maxLength={80} /></Field>
                <Field label="Your learning goal" className="full-field">
                  <Textarea name="goal" rows={3} placeholder="What would you like to be able to do?" maxLength={500} />
                </Field>
              </LearningFormCard>
            </>
          )}
        </section>

        <section className={`view tool-view ${page === "quiz" ? "" : "hidden"}`}>
          {quiz ? (
            <>
              <div className="quiz-topline">
                <Button variant="link" className="text-button" onClick={() => { setQuiz(null); setQuizAnswers({}); setQuizQuestionIndex(0); setQuizSubmitted(false); }}>← New quiz</Button>
                <span className="quiz-count">{quiz.questions.length} questions</span>
              </div>
              <PageHeading className="quiz-heading" eyebrow="CHECK YOUR UNDERSTANDING" description={`${quiz.level || ""} · Take your time, you’ve got this.`}>
                {quiz.topic || "Your quiz"}
              </PageHeading>
              {quizSubmitted ? renderQuizResults() : renderQuizQuestions()}
            </>
          ) : (
            <>
              <PageHeading eyebrow="LEARN BY DOING" description="A quick quiz turns what you’ve learned into something you can recall.">
                Make knowledge<br />stick<span className="heading-period">.</span>
              </PageHeading>
              <LearningFormCard
                icon={ClipboardCheck}
                title="Make me a quiz"
                description="Questions tailored to your learning journey"
                quiz
                buttonText="Generate my quiz"
                loadingText="Writing your questions..."
                loading={quizLoading}
                onSubmit={submitQuiz}
              >
                <Field label="Quiz topic" required className="full-field">
                  <Input name="topic" placeholder="e.g. Java streams and lambdas" required maxLength={160} />
                </Field>
                <Field label="Your experience level" required>
                  <UserSelect label="Your experience level" value={quizLevel} onValueChange={setQuizLevel} />
                </Field>
                <Field label="Number of questions" required>
                  <Input name="questionCount" type="number" min="1" max="30" defaultValue="5" required />
                </Field>
                <Field label="Learning goal" className="full-field">
                  <Textarea name="goal" rows={3} placeholder="Anything specific you want to practice?" maxLength={500} />
                </Field>
              </LearningFormCard>
            </>
          )}
          {quiz && !quizSubmitted && <p className="practice-score-note">Your score is for practice; the backend doesn't currently provide quiz evaluation.</p>}
        </section>
      </main>
    </div>
  );
}
