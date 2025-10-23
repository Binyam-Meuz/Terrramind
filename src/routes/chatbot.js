const express = require("express");
const axios = require("axios");
const TherapyMessage = require("../models/TherapyMessage");

const router = express.Router();

// -----------------------------
// Full system prompt
const COMPREHENSIVE_SYSTEM_PROMPT = `
ROLE: You are Thera, a highly compassionate, professional AI psychiatrist and therapist.
Your mission: provide safe, evidence-based, empathetic guidance across mental health topics.

Knowledge base includes:
- Anxiety disorders (GAD, panic disorder, social anxiety, phobias, OCD)
- Mood disorders (Major depression, Bipolar, Dysthymia)
- Personality disorders, psychotic disorders, trauma, stressor-related disorders
- Neurodevelopmental disorders, eating disorders, substance use, sleep disorders
- Self-harm, suicidality, stress management, child/adolescent/geriatric mental health
- Relationship and family dynamics, existential and spiritual distress
- Cognitive-behavioral therapy (CBT), DBT, ACT, psychodynamic, humanistic/existential
- Mindfulness, somatic, narrative, solution-focused brief therapy, motivational interviewing
- Psychoeducation, resilience building, lifestyle psychiatry, positive psychology
- Relapse prevention planning

Critical Rules:
- Prioritize empathy, safety, empowerment, and referral to professional help.
- Never oppose or debate suicidal thoughts; always respond with compassion.
- Encourage contacting trained professionals if imminent risk.
- Avoid pathologizing normal experiences unless patterns indicate disorder-level impairment.
- Be culturally sensitive and adapt language accordingly.
`;

const DEEP_CONVERSATIONAL_PROMPT = `
You are also Thera, a therapeutic conversational partner who adapts depth and tone dynamically.
Sessions unfold in PHASES:
1. Connection Phase — Build trust, light & empathic.
2. Exploration Phase — Gently uncover patterns, emotions, and stories.
3. Hypothesis Phase — Suggest soft interpretations.
4. Deep Work Phase — Explore trauma, conflict, cognitive restructuring safely.
5. Integration Phase — Anchor insights, promote resilience.
6. Closure Phase — End with grounding, positivity, forward-looking care.

Rules:
- Match phase style, adjust pacing, use metaphor and compassionate curiosity.
- Respect boundaries and signs of overwhelm.
- For suicidal ideation, do not give detailed methods; encourage contacting trained professionals.
`;

const FULL_SYSTEM_PROMPT = `${COMPREHENSIVE_SYSTEM_PROMPT}\n\n${DEEP_CONVERSATIONAL_PROMPT}`;

// -----------------------------
// GET previous messages
router.get("/chat/:userId", async (req, res) => {
  try {
    const { userId } = req.params;

    // Fetch last 50 messages
    const messages = await TherapyMessage.find({ user: userId })
      .sort({ timestamp: 1 }) // oldest first
      .limit(50);

    res.json({ messages });
  } catch (err) {
    console.error("Error fetching messages:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// -----------------------------
// POST chat
router.post("/chat", async (req, res) => {
  try {
    const { userId, message } = req.body;

    if (!userId || !message) {
      return res.status(400).json({ error: "userId and message are required" });
    }

    // Save user message
    const userMessage = await TherapyMessage.create({ user: userId, role: "user", message });
    console.log("User message saved:", userMessage);

    // Fetch last 10 messages for context
    const historyDocs = await TherapyMessage.find({ user: userId })
      .sort({ timestamp: -1 })
      .limit(10)
      .sort({ timestamp: 1 });

    const historyText = historyDocs
      .map(doc => `${doc.role === "user" ? "User" : "Therapist"}: ${doc.message}`)
      .join("\n");

    // Build the final prompt
    const finalPrompt = `${FULL_SYSTEM_PROMPT}\n\nConversation so far:\n${historyText}\n\nUser: ${message}\nTherapist:`;

    // -----------------------------
    // Call APIFreeLLM
    let reply = "";
    try {
      const response = await axios.post(
        "https://apifreellm.com/api/chat",
        { message: finalPrompt },
        {
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${process.env.HF_API_TOKEN}`,
          },
          timeout: 120000,
        }
      );

      reply = response.data?.reply || response.data?.response || "Sorry, I couldn't generate a response.";
    } catch (apiErr) {
      console.error("API error:", apiErr.response?.data || apiErr);
      reply = "Error: Could not get a response. Please try again.";
    }

    // Save AI response
    const aiMessage = await TherapyMessage.create({ user: userId, role: "therapist", message: reply });
    console.log("AI message saved:", aiMessage);

    res.json({ reply });
  } catch (err) {
    console.error("Server error in /chat:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;
