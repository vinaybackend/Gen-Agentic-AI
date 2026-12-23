package com.vinay.ai.learning.assistant.dto.response;

import java.util.List;

public record QuizResponse(
        String topic,
        String level,
        int totalQuestions,
        List<QuizQuestions> questions
) {
}

