Create a -question quiz on {topic}

Student level: {level}
Language:{language}
numberOfQuestions:{numberOfQuestions}

Requirements:
- Generate exactly  questions.
- Start with concepts appropriate for the student's knowledge level.
- Each question must have exactly 4 multiple-choice options.
- Each option must have a unique ID: A, B, C, or D.
- Only one option must be correct.
- Provide the correct answer using its option ID.
- Provide a clear explanation of why the answer is correct.
- Questions should test understanding, not just memorization.
- Avoid repeating the same questions or concepts.
- Keep the questions relevant to the given topic and student level.
- Use simple and clear language.
- Ensure all questions and answers are technically accurate.
Output requirements:
- Return the quiz in a structured format.
- Include the topic, student level, total number of questions, and questions.
- Each question must contain:
  1. question
  2. options (id and text)
  3. correctAnswer
  4. explanation
- Do not include additional introductory or concluding text.