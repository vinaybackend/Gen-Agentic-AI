package com.vinay.ai.learning.assistant.dto.request;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AiRequest(
        @NotBlank(message = "Topic is required ")
        @Size(min = 5,message = "Minimum character 5 required in message")
        String message,
         @NotBlank(message = "level required ")
         String level,
         String technology,
        @NotBlank
        String conversationId

) {
}
