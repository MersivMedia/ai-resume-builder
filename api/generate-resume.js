const OpenAI = require('openai');

let openai;
if (process.env.OPENAI_API_KEY) {
    openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

export default async function handler(req, res) {
    // CORS headers
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
    res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    // Rate limiting: 3 resumes per day per IP
    const clientIP = req.headers['x-forwarded-for'] || req.connection.remoteAddress || 'unknown';
    const today = new Date().toDateString();
    const rateLimitKey = `${clientIP}_${today}`;
    
    // Simple in-memory rate limiting (in production, use Redis or database)
    if (!global.rateLimitStore) {
        global.rateLimitStore = {};
    }
    
    if (!global.rateLimitStore[rateLimitKey]) {
        global.rateLimitStore[rateLimitKey] = 0;
    }
    
    if (global.rateLimitStore[rateLimitKey] >= 3) {
        return res.status(429).json({ 
            error: 'Rate limit exceeded',
            message: 'You have reached your daily limit of 3 resumes. Please try again tomorrow!'
        });
    }
    
    // Increment the counter
    global.rateLimitStore[rateLimitKey]++;

    const { text: inputData } = req.body;

    if (!inputData || inputData.trim().length === 0) {
        return res.status(400).json({ error: 'Input text is required' });
    }

    try {
        // Demo mode fallback when no API key
        if (!openai) {
            return res.json({
                result: `**JOHN SMITH**\n📧 john.smith@email.com | 📱 (555) 123-4567 | 💼 LinkedIn: linkedin.com/in/johnsmith\n\n**PROFESSIONAL SUMMARY**\nExperienced Software Engineer with 3+ years developing scalable web applications using Python and React. Proven track record of improving system performance by 40% and leading cross-functional teams of 5+ developers.\n\n**TECHNICAL SKILLS**\n• Programming: Python, JavaScript, React, Node.js, SQL\n• Tools: Git, Docker, AWS, Jenkins, Agile/Scrum\n• Databases: PostgreSQL, MongoDB, Redis\n\n**PROFESSIONAL EXPERIENCE**\n\n**Senior Software Engineer** | TechCorp Inc. | 2022-Present\n• Developed 5 high-traffic web applications serving 10K+ daily users\n• Optimized database queries reducing load times by 35%\n• Mentored 3 junior developers and led code review processes\n\n**Software Engineer** | StartupXYZ | 2021-2022\n• Built responsive React components used across 15+ product features\n• Implemented automated testing increasing code coverage to 90%\n• Collaborated with UX team to deliver pixel-perfect user interfaces`,
                demo: true,
                message: "This is a demo response. Add OPENAI_API_KEY environment variable for live AI generation."
            });
        }

        // Real OpenAI API call
        const completion = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [
                {
                    role: "system",
                    content: `You are a professional resume writer and career strategist with 15+ years of experience helping people land their dream jobs. Create comprehensive, ATS-optimized resumes that highlight achievements with quantifiable metrics. Requirements: 1) Use strong action verbs and specific results 2) Include professional summary, skills section, and work experience 3) Format with clear sections and bullet points 4) Optimize for Applicant Tracking Systems (ATS) 5) Focus on achievements rather than job duties 6) Use industry-appropriate keywords and terminology 7) Ensure professional formatting in markdown`
                },
                {
                    role: "user", 
                    content: inputData
                }
            ],
            max_tokens: 3000,
            temperature: 0.7,
        });

        const result = completion.choices[0].message.content;

        res.json({
            result: result,
            demo: false
        });

    } catch (error) {
        console.error('Error:', error);
        
        // Fallback to demo response on error
        res.json({
            result: `**JOHN SMITH**\n📧 john.smith@email.com | 📱 (555) 123-4567 | 💼 LinkedIn: linkedin.com/in/johnsmith\n\n**PROFESSIONAL SUMMARY**\nExperienced Software Engineer with 3+ years developing scalable web applications using Python and React. Proven track record of improving system performance by 40% and leading cross-functional teams of 5+ developers.\n\n**TECHNICAL SKILLS**\n• Programming: Python, JavaScript, React, Node.js, SQL\n• Tools: Git, Docker, AWS, Jenkins, Agile/Scrum\n• Databases: PostgreSQL, MongoDB, Redis\n\n**PROFESSIONAL EXPERIENCE**\n\n**Senior Software Engineer** | TechCorp Inc. | 2022-Present\n• Developed 5 high-traffic web applications serving 10K+ daily users\n• Optimized database queries reducing load times by 35%\n• Mentored 3 junior developers and led code review processes\n\n**Software Engineer** | StartupXYZ | 2021-2022\n• Built responsive React components used across 15+ product features\n• Implemented automated testing increasing code coverage to 90%\n• Collaborated with UX team to deliver pixel-perfect user interfaces`,
            demo: true,
            message: "Temporary issue with AI service. Showing demo response.",
            error: error.message
        });
    }
}