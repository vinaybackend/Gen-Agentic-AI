package vinay.studyBot.payload;

import com.fasterxml.jackson.annotation.JsonProperty;

public record Choice(
        int index,
        Message message,
        @JsonProperty("finish_reason")
        String finishReason
) {
}
