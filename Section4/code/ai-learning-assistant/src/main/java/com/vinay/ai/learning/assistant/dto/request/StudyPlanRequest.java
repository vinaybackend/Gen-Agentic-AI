package com.vinay.ai.learning.assistant.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;

public record StudyPlanRequest(
        @NotBlank
        String topic,
        @NotBlank
        String level,
        @Max(30)
        int duration,
        String technology,
        String goal,
        String dailyStudyTime,
        String conversationId

) {
}
