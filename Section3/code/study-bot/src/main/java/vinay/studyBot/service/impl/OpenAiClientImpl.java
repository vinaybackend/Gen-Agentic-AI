package vinay.studyBot.service.impl;

import tools.jackson.databind.ObjectMapper;
import vinay.studyBot.config.AppConstants;
import vinay.studyBot.payload.ChatRequest;
import vinay.studyBot.payload.ChatResponse;
import vinay.studyBot.payload.Message;
import vinay.studyBot.service.AiClient;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;

public class OpenAiClientImpl implements AiClient {

    private final String apiKey;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public OpenAiClientImpl(String apiKey){
        this.apiKey=apiKey;
        this.objectMapper=new ObjectMapper();
        this.httpClient= HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    }

    @Override
    public ChatResponse chat(List<Message> message) {

        try {
            ChatRequest chatRequest = createChatRequest(message);

            String json = serialize(chatRequest);

            HttpRequest request = createHttpRequest(json);

            HttpResponse<String> response = sendHttpRequest(request);

            validateResponse(response);

            return deSerialize(response.body());

        } catch (InterruptedException e) {

            Thread.currentThread().interrupt();

            throw new RuntimeException("AI request interrupted", e);

        } catch (Exception e) {

            throw new RuntimeException(
                    "Failed to communicate with AI: " + e.getMessage(), e
            );
        }
    }

    private ChatResponse deSerialize(String body) {
        return this.objectMapper.readValue(body,ChatResponse.class);

    }

    private void validateResponse(HttpResponse<String> response) {
        int status=response.statusCode();
        if (status>=200 && status<300){
            return ;
        }
        throw new RuntimeException("OpenApi request fails" +status);

    }

    private HttpResponse<String> sendHttpRequest(HttpRequest request) throws IOException, InterruptedException {

        return httpClient.send(request,HttpResponse.BodyHandlers.ofString());
    }

    private HttpRequest createHttpRequest(String json) {

        return HttpRequest.newBuilder().uri(URI.create(AppConstants.API_URL)).timeout(Duration.ofSeconds(30))
                .header("Authentication","Bearer" +this.apiKey)
                .header("content-type","application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json)).build();
    }

    private String serialize(ChatRequest chatRequest) {
        return this.objectMapper.writeValueAsString(chatRequest);

    }

    private ChatRequest createChatRequest(List<Message> message) {
        return new ChatRequest(AppConstants.MODEL,message);
    }
}
