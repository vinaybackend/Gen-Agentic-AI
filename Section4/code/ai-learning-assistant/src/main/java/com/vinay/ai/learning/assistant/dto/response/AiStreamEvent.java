package com.vinay.ai.learning.assistant.dto.response;

public record AiStreamEvent(
        String type,
        String content
) {
}
