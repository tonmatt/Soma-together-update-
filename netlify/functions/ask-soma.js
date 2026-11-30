exports.handler = async function (event) {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: "Method not allowed" })
    };
  }

  try {
    const { question, level } = JSON.parse(event.body || "{}");

    if (!question || typeof question !== "string" || !question.trim()) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Please enter a question." })
      };
    }

    if (question.length > 1200) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Question is too long." })
      };
    }

    return {
      statusCode: 200,
      body: JSON.stringify({
        answer: "Soma AI is being connected. Your question was received: " + question.trim(),
        level: level || "General"
      })
    };

  } catch (error) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: "Invalid request." })
    };
  }
};
