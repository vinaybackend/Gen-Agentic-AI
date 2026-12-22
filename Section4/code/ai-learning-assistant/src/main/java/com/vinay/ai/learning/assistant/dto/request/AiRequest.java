package com.vinay.ai.learning.assistant.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AiRequest(
        @NotBlank(message = "question is required ")
        @Size(min = 5,message = "Minimum character 5 required in question")
        String question
) {
}
