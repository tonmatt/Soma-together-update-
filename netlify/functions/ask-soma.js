exports.handler = async function (event) {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ error: "Method not allowed" })
    };
  }

  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: "Soma AI is not configured yet."
      })
    };
  }

  try {
    const { question, level } = JSON.parse(event.body || "{}");

    if (
      typeof question !== "string" ||
      !question.trim() ||
      question.length > 1200
    ) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error: "Please enter a valid question."
        })
      };
    }

    const response = await fetch(
      "https://api.openai.com/v1/responses",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "gpt-6.2-sol",
          store: false,
          instructions:
            "You are Soma AI, the educational assistant for SomaTogether. " +
            "Help Primary, Secondary and College students learn all subjects. " +
            "Adapt your explanations to the student's level. " +
            "Explain concepts clearly, use examples and guide students step by step. " +
            "Be accurate, respectful, encouraging and safe.",
          input:
            "Student level: " + (level || "General") +
            "\nStudent question: " + question.trim(),
          max_output_tokens: 700
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("OpenAI API error:", data);

      return {
        statusCode: 502,
        body: JSON.stringify({
          error: "Soma AI could not answer. Please try again later."
        })
      };
    }

    const answer = (data.output || [])
      .filter(item => item.type === "message")
      .flatMap(item => item.content || [])
      .filter(item => item.type === "output_text")
      .map(item => item.text)
      .join("\n");

    if (!answer) {
      throw new Error("No answer returned by AI.");
    }

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ answer })
    };

  } catch (error) {
    console.error("Soma AI error:", error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        error: "Something went wrong. Please try again."
      })
    };
  }
};
