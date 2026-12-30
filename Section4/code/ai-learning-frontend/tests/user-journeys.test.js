import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";
import { JSDOM } from "jsdom";
import path from "node:path";

const bundle = await build({
  entryPoints: ["tests/entry.jsx"],
  bundle: true,
  write: false,
  format: "iife",
  platform: "browser",
  jsx: "automatic",
  alias: { "@": path.resolve("src") },
  loader: { ".css": "empty" },
});
const appScript = bundle.outputFiles[0].text;

const streamResponse = (events) => new Response(new ReadableStream({
  start(controller) {
    events.forEach((event) => controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(event)}\n\n`)));
    controller.close();
  },
}), { headers: { "Content-Type": "text/event-stream" } });

async function createHarness(api, savedConversations) {
  const dom = new JSDOM("<!doctype html><title>AI Learning Assistant</title><div id=\"app\"></div>", {
    url: "http://localhost:5173",
    runScripts: "outside-only",
    pretendToBeVisual: true,
  });
  if (savedConversations) {
    dom.window.localStorage.setItem("orbit-learning-assistant-conversations", savedConversations);
  }
  Object.defineProperty(dom.window.crypto, "randomUUID", {
    value: () => `test-${Math.random().toString(16).slice(2)}`,
  });
  dom.window.TextDecoder = TextDecoder;
  dom.window.ResizeObserver = class TestResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  dom.window.MessageChannel = class TestMessageChannel {
    constructor() {
      this.port1 = { onmessage: null };
      this.port2 = {
        postMessage: () => setTimeout(() => this.port1.onmessage?.(), 0),
        close: () => {},
      };
    }
  };
  dom.window.IS_REACT_ACT_ENVIRONMENT = true;
  dom.window.scrollTo = () => {};
  dom.window.HTMLElement.prototype.scrollIntoView = () => {};
  const requests = [];
  dom.window.fetch = async (url, options) => {
    const body = options.body ? JSON.parse(options.body) : undefined;
    requests.push({ url, body });
    return api(url, body, requests);
  };
  dom.window.eval(appScript);
  await dom.window.__act(async () => dom.window.__mountApp());
  return { dom, window: dom.window, requests };
}

async function act(window, callback) {
  await window.__act(async () => callback());
}

async function waitFor(window, assertion, timeoutMs = 1800) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (assertion()) return;
    await act(window, () => new Promise((resolve) => setTimeout(resolve, 10)));
  }
  assert.ok(assertion(), "Expected UI state was not reached before timeout");
}

function changeInput(window, input, value) {
  const prototype = input instanceof window.HTMLTextAreaElement
    ? window.HTMLTextAreaElement.prototype
    : window.HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(prototype, "value").set.call(input, value);
  input.dispatchEvent(new window.Event("input", { bubbles: true }));
}

const healthyApi = async (url) => {
  if (url.endsWith("/ask/stream")) {
    return streamResponse([
      { type: "CONTENT", content: "Spring AI keeps " },
      { type: "CONTENT", content: "the model on the backend." },
      { type: "DONE", content: null },
    ]);
  }
  if (url.endsWith("/study-plan")) {
    return Response.json({
      title: "Spring AI plan",
      description: "A focused plan",
      days: [{ day: 1, title: "First steps", topics: ["ChatClient"], tasks: ["Build a prompt"] }],
    });
  }
  if (url.endsWith("/quiz")) {
    return Response.json({
      topic: "Spring AI",
      level: "Beginner",
      totalQuestions: 2,
      questions: [
        {
          question: "Which layer owns the AI key?",
          options: [{ id: "A", text: "Backend" }, { id: "B", text: "Browser" }],
          correctAnswer: "A",
          explanation: "Provider credentials belong on the server.",
        },
        {
          question: "What maintains context?",
          options: [{ id: "A", text: "Conversation ID" }, { id: "B", text: "CSS class" }],
          correctAnswer: "A",
          explanation: "Reuse the conversation ID to retrieve its memory.",
        },
      ],
    });
  }
  return Response.json({ response: "A non-streaming answer." });
};

test("shadcn UI and MCP configuration keep the application named AI Learning Assistant", async () => {
  const { dom, window } = await createHarness(healthyApi);
  assert.equal(window.document.title, "AI Learning Assistant");
  assert.match(window.document.querySelector(".brand").textContent, /AI Learning Assistant/);
  assert.match(window.document.body.textContent, /Jeery/);
  assert.equal(window.document.querySelector(".brand-avatar").getAttribute("src"), "/jeery-avatar.svg");
  assert.equal(window.document.querySelector(".secure-pill"), null, "private-space label is removed");
  assert.ok(window.document.querySelector('[data-slot="button"]'));
  window.__unmountApp();
  dom.window.close();
});

test("chat streams progressively, preserves conversation memory IDs, and isolates new chats", async () => {
  const { dom, window, requests } = await createHarness(healthyApi);
  const firstId = window.document.querySelector(".conversation-item.selected")?.dataset.conversationId;
  const input = window.document.querySelector("#chat-input");
  const technology = window.document.querySelector("#chat-technology");
  const send = window.document.querySelector(".send-button");

  assert.ok(technology, "technology field is available in the chat composer");
  await act(window, () => changeInput(window, technology, "Spring AI"));
  assert.equal(technology.value, "Spring AI", "technology field accepts text");
  assert.equal(input.maxLength, 10001);
  assert.equal(send.disabled, true, "empty questions are not sendable");
  assert.match(window.document.querySelector(".stream-state").textContent, /ON/);
  assert.equal(window.document.querySelector("#stream-toggle").getAttribute("aria-label"), "Live streaming on");
  await act(window, () => changeInput(window, input, "What is Spring AI?"));
  assert.equal(send.disabled, false);

  await act(window, () => {
    window.document.querySelector(".composer").dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }));
    window.document.querySelector(".composer").dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }));
  });
  await waitFor(window, () => window.document.querySelector(".assistant-row:last-of-type .message-text")?.textContent.includes("backend"));

  const firstRequest = requests.find((request) => request.url.endsWith("/ask/stream"));
  assert.ok(firstRequest);
  assert.equal(firstRequest.body.message, "What is Spring AI?");
  assert.equal(firstRequest.body.technology, "Spring AI");
  const conversationId = firstRequest.body.conversationId;
  assert.ok(conversationId);
  assert.equal(requests.filter((request) => request.url.endsWith("/ask/stream")).length, 1, "duplicate submits only make one request");

  await act(window, () => changeInput(window, window.document.querySelector("#chat-input"), "How does it help?"));
  await act(window, () => window.document.querySelector(".composer").dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })));
  await waitFor(window, () => requests.filter((request) => request.url.endsWith("/ask/stream")).length === 2);
  assert.equal(requests.filter((request) => request.url.endsWith("/ask/stream"))[1].body.conversationId, conversationId);

  await act(window, () => window.document.querySelector(".new-chat").click());
  const newConversationId = window.document.querySelector(".conversation-item.selected")?.dataset.conversationId;
  assert.notEqual(newConversationId, firstId);
  assert.equal(window.document.querySelectorAll(".user-row").length, 0, "new conversation starts without old messages");

  const storage = window.localStorage.getItem("orbit-learning-assistant-conversations");
  window.__unmountApp();
  dom.window.close();
  const reloaded = await createHarness(healthyApi, storage);
  assert.equal(reloaded.window.document.querySelectorAll(".user-row").length, 0, "reload opens the most recent empty conversation");
  assert.ok(reloaded.window.document.querySelectorAll(".conversation-item").length >= 2, "previous conversation list is persisted in this browser");
  reloaded.window.__unmountApp();
  reloaded.dom.window.close();
});

test("live streaming state is clearly labeled and colored on and off", async () => {
  const { dom, window } = await createHarness(healthyApi);
  const toggle = window.document.querySelector("#stream-toggle");
  const status = window.document.querySelector(".stream-state");
  const label = window.document.querySelector(".stream-toggle");
  assert.equal(status.textContent, "ON");
  assert.ok(label.classList.contains("stream-on"));

  await act(window, () => toggle.click());
  assert.equal(status.textContent, "OFF");
  assert.equal(toggle.getAttribute("aria-label"), "Live streaming off");
  assert.ok(label.classList.contains("stream-off"));

  await act(window, () => toggle.click());
  assert.equal(status.textContent, "ON");
  assert.equal(toggle.getAttribute("aria-label"), "Live streaming on");
  window.__unmountApp();
  dom.window.close();
});

test("empty, short, and oversized questions never reach the backend", async () => {
  const { dom, window, requests } = await createHarness(healthyApi);
  const input = window.document.querySelector("#chat-input");
  const form = window.document.querySelector(".composer");
  const send = window.document.querySelector(".send-button");

  await act(window, () => changeInput(window, input, "   "));
  assert.equal(send.disabled, true);
  await act(window, () => form.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })));
  assert.match(window.document.querySelector('[role="alert"]').textContent, /at least 5 characters/i);

  await act(window, () => changeInput(window, input, "four"));
  assert.equal(send.disabled, true);
  await act(window, () => form.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })));
  assert.equal(requests.length, 0);

  await act(window, () => changeInput(window, input, "a".repeat(10001)));
  assert.equal(send.disabled, true);
  await act(window, () => form.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })));
  assert.match(window.document.querySelector('[role="alert"]').textContent, /under 10,000 characters/i);
  assert.equal(requests.length, 0);
  window.__unmountApp();
  dom.window.close();
});

test("study plan and quiz journeys render structured output, score, and feedback", async () => {
  const { dom, window, requests } = await createHarness(healthyApi);
  await act(window, () => window.document.querySelector('[data-page="study"]').click());
  const studyForm = window.document.querySelector(".form-card form");
  const topicInput = studyForm.querySelector('input[name="topic"]');
  await act(window, () => changeInput(window, topicInput, "Spring AI"));
  await act(window, () => studyForm.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })));
  await waitFor(window, () => window.document.querySelector(".day-card"));
  assert.match(window.document.querySelector(".day-card").textContent, /Build a prompt/);
  assert.equal(requests.find((request) => request.url.endsWith("/study-plan")).body.duration, 7);
  const createAnotherPlan = window.document.querySelector(".plan-new-button");
  assert.ok(createAnotherPlan, "create another plan action is visible outside the title");
  assert.match(createAnotherPlan.textContent, /Create another plan/);
  await act(window, () => createAnotherPlan.click());
  await waitFor(window, () => window.document.querySelector(".form-card"));
  const secondPlanForm = window.document.querySelector(".form-card form");
  await act(window, () => changeInput(window, secondPlanForm.querySelector('input[name="topic"]'), "Spring AI"));
  await act(window, () => secondPlanForm.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })));
  await waitFor(window, () => window.document.querySelector(".day-card"));

  await act(window, () => window.document.querySelector('[data-page="quiz"]').click());
  const quizForm = window.document.querySelector(".form-card form");
  await act(window, () => changeInput(window, quizForm.querySelector('input[name="topic"]'), "Spring AI"));
  await act(window, () => quizForm.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })));
  await waitFor(window, () => window.document.querySelectorAll(".question-card").length === 1);
  assert.match(window.document.querySelector(".quiz-progress-label").textContent, /Question 1 of 2/);
  const correct = window.document.querySelector('input[name="question-0"][value="A"]');
  await act(window, () => correct.click());
  const firstFeedback = window.document.querySelector(".question-card .answer-feedback");
  assert.match(firstFeedback.textContent, /Correct!/);
  assert.match(firstFeedback.textContent, /Correct answer: Backend/);
  assert.match(firstFeedback.textContent, /Provider credentials belong on the server/);
  await act(window, () => window.document.querySelector(".quiz-nav-button.primary-button").click());
  assert.match(window.document.querySelector(".quiz-progress-label").textContent, /Question 2 of 2/);
  assert.equal(window.document.querySelectorAll(".question-card").length, 1, "only the active question is rendered");
  const incorrect = window.document.querySelector('input[name="question-1"][value="B"]');
  await act(window, () => incorrect.click());
  const secondFeedback = window.document.querySelector(".question-card .answer-feedback");
  assert.match(secondFeedback.textContent, /Not quite/);
  assert.match(secondFeedback.textContent, /Correct answer: Conversation ID/);
  assert.match(secondFeedback.textContent, /Reuse the conversation ID/);
  assert.equal(window.document.querySelector(".quiz-nav-button.primary-button").disabled, false);
  await act(window, () => window.document.querySelector(".quiz-nav-button.primary-button").click());
  await waitFor(window, () => window.document.querySelector(".score-card"));
  assert.match(window.document.querySelector(".score-card").textContent, /1 out of 2/);
  assert.match(window.document.querySelector(".results-list").textContent, /Provider credentials belong on the server/);
  assert.match(window.document.querySelector(".results-list").textContent, /Conversation ID/);
  window.__unmountApp();
  dom.window.close();
});

test("backend failures are safe and retryable; interrupted streams keep their partial answer", async () => {
  let shouldFail = true;
  const api = async (url) => {
    if (url.endsWith("/ask/stream") && shouldFail) {
      shouldFail = false;
      return Response.json({ message: "NullPointerException at internal.Service:42" }, { status: 500 });
    }
    if (url.endsWith("/ask/stream")) {
      return streamResponse([
        { type: "CONTENT", content: "A partial but useful answer." },
        { type: "ERROR", content: "provider credentials and internal details" },
      ]);
    }
    return healthyApi(url);
  };
  const { dom, window } = await createHarness(api);
  await act(window, () => changeInput(window, window.document.querySelector("#chat-input"), "Explain Spring AI"));
  await act(window, () => window.document.querySelector(".composer").dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })));
  await waitFor(window, () => window.document.querySelector(".retry-button"));
  const failedText = window.document.querySelector(".error-row .message-text").textContent;
  assert.match(failedText, /couldn't complete/i);
  assert.doesNotMatch(failedText, /NullPointerException|internal\.Service|500/);

  await act(window, () => window.document.querySelector(".retry-button").click());
  await waitFor(window, () => window.document.querySelector(".error-row .message-text")?.textContent.includes("partial but useful"));
  const interruptedText = window.document.querySelector(".error-row .message-text").textContent;
  assert.match(interruptedText, /partial but useful answer/i);
  assert.match(interruptedText, /couldn't complete/i);
  assert.doesNotMatch(interruptedText, /provider credentials|internal details/);
  window.__unmountApp();
  dom.window.close();
});

test("backend-unavailable chat errors are actionable without exposing transport details", async () => {
  const { dom, window } = await createHarness(async () => {
    throw new TypeError("fetch failed: ECONNREFUSED 127.0.0.1:8080");
  });
  await act(window, () => changeInput(window, window.document.querySelector("#chat-input"), "Explain Spring AI"));
  await act(window, () => window.document.querySelector(".composer").dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })));
  await waitFor(window, () => window.document.querySelector(".retry-button"));
  const error = window.document.querySelector(".error-row .message-text").textContent;
  assert.match(error, /check your connection/i);
  assert.doesNotMatch(error, /ECONNREFUSED|127\.0\.0\.1/);
  window.__unmountApp();
  dom.window.close();
});
