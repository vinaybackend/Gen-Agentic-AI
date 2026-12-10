package vinay.studyBot.service;

import vinay.studyBot.payload.ChatResponse;
import vinay.studyBot.payload.Message;

import java.util.List;

public interface AiClient {
    ChatResponse chat(List<Message> message);
}
