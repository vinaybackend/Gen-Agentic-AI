package vinay.studyBot.payload;

import java.util.List;

public record ChatRequest(
        String model,
        List<Message> messages
) {
}
