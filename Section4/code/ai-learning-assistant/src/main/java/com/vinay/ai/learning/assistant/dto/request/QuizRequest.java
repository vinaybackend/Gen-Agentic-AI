package com.vinay.ai.learning.assistant.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

public record QuizRequest(
        @NotBlank(message = "Topic is required")
        String topic,

        @NotBlank(message = "Level is required")
        String level,

        @Min(value = 1, message = "At least 1 question is required")
        @Max(value = 30, message = "Maximum 20 questions are allowed")
        int numberOfQuestions,

        @NotBlank(message = "Language is required")
        String language
) {
}
