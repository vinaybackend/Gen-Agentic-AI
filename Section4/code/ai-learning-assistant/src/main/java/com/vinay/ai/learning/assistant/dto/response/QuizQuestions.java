package com.vinay.ai.learning.assistant.dto.response;

import java.util.List;

public record QuizQuestions(
        String question,
        List<QuizOptions> options,
        String correctAnswer,
        String explanation
) {
}

