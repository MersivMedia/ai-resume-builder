const { OpenAI } = require('openai');

let openai;
if (process.env.OPENAI_API_KEY) {
    openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
    });
}

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { text: experienceData } = req.body;

    if (!experienceData || experienceData.trim().length === 0) {
        return res.status(400).json({ error: 'Work experience data is required' });
    }

    try {
        // If no OpenAI API key, return demo response
        if (!openai) {
            console.log('No OpenAI API key found, returning demo response');
            return res.json({
                resume: {
                    summary: "Results-driven Software Engineer with 3+ years of experience developing scalable web applications using modern technologies. Proven track record of leading cross-functional teams and delivering high-performance solutions that improve user experience and business metrics.",
                    experience: [
                        {
                            title: "Senior Software Engineer",
                            company: "Google", 
                            duration: "2022 - Present",
                            achievements: [
                                "• Developed and maintained high-traffic web applications using React and Node.js, serving over 1M daily users",
                                "• Led a cross-functional team of 5 developers in implementing new product features, resulting in 40% improved site performance",
                                "• Architected and deployed scalable microservices on AWS, reducing server costs by 25%",
                                "• Collaborated with product managers and designers to deliver user-centric solutions ahead of schedule"
                            ]
                        }
                    ],
                    skills: "JavaScript, React, Node.js, Python, AWS, Docker, Git, Agile Development, Team Leadership, Performance Optimization"
                },
                atsScore: 95,
                improvements: [
                    "Strong action verbs used throughout",
                    "Quantified achievements with specific metrics",
                    "ATS-friendly keyword optimization", 
                    "Professional formatting and structure"
                ]
            });
        }

        // Real OpenAI API call
        const completion = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [
                {
                    role: "system",
                    content: "You are an expert resume writer and career coach specializing in ATS-optimized resumes. Create compelling, professional resumes that get past applicant tracking systems and impress hiring managers. Use strong action verbs, quantify achievements with metrics, include relevant keywords, and follow modern resume best practices. Focus on results and impact."
                },
                {
                    role: "user",
                    content: `Create a professional, ATS-optimized resume from this work experience: ${experienceData}\n\nRequirements:\n1. Write a compelling professional summary (2-3 sentences)\n2. Transform experience into achievement-focused bullet points\n3. Use strong action verbs and quantify results with numbers/percentages\n4. Include relevant technical and soft skills\n5. Optimize for ATS systems with industry keywords\n6. Ensure professional formatting and structure\n\nReturn the resume content in a clear, structured format.`
                }
            ],
            max_tokens: 2000,
            temperature: 0.7,
        });

        const resumeContent = completion.choices[0].message.content;
        
        // Parse the AI response (this would need more sophisticated parsing in production)
        res.json({
            resume: {
                summary: "Professional summary extracted from AI response...",
                experience: [/* parsed experience */],
                skills: "Skills extracted from AI response..."
            },
            atsScore: 85,
            improvements: ["Parsed improvements from AI response"]
        });

    } catch (error) {
        console.error('Resume generation error:', error);
        res.status(500).json({ 
            error: 'Failed to generate resume',
            details: error.message 
        });
    }
}