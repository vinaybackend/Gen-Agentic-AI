package com.vinay.ai.learning.assistant.dto.response;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;

import java.util.List;

public record StudyDay(
        @Min(1)
        int day,
        @NotEmpty
        String title,
        @NotEmpty
        List<String> topics,
        @NotEmpty
        List<String> tasks
) {
}
