let questions = [];
let currentQuestion = 0;
let score = 0;
let selectedAnswer = null;
let timer;
let timeLeft = 0;
let userAnswers=[]
async function startQuiz() {
    let topic = document.getElementById("topic").value;
    let difficulty = document.getElementById("difficulty").value;
    let numQuestions = document.getElementById("numQuestions").value;
    timeLeft = document.getElementById("timeLimit").value;
    if (!topic || !numQuestions || !timeLeft) {
        alert("Please fill all fields");
        return;
    }
    const prompt = `
Generate ${numQuestions} multiple choice questions on ${topic}.
Difficulty: ${difficulty}.

Return ONLY JSON like this:

[
{
"question":"...",
"options":["A","B","C","D"],
"answer":"A",
"explanation":"Short explanation why A is correct"
}
]
`;

    try{
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${API_KEY}`,
            {
                method: "POST",
                headers:{
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    contents: [
                        {
                            parts:[{text: prompt}]
                        }
                    ]
                })
            }
        );

        const data=await response.json();
        let text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) {
            alert("Invalid API response");
            return;
        }
        text = text.replace(/```json|```/g, "");
        let start = text.indexOf("[");
        let end = text.lastIndexOf("]");
        let jsonText = text.substring(start, end + 1);
        questions = JSON.parse(jsonText);
        document.getElementById("config").style.display = "none";
        document.getElementById("quiz").style.display = "block";
        startTimer();
        showQuestion();
    } catch (error) {
        console.error(error);
        alert("Error generating quiz. Check console.");
    }
}
function startTimer(){
    timer=setInterval(()=>{
        timeLeft--;
        document.getElementById("timer").innerText="Time Left"+timeLeft+"sec"
        if(timeLeft<=0){
            clearInterval(timer)
            submitQuiz();
        }
    },1000)
}
function showQuestion(){
    let q = questions[currentQuestion];
    document.getElementById("question").innerText = q.question;
    let optionsDiv = document.getElementById("options");
    optionsDiv.innerHTML = "";
    selectedAnswer = userAnswers[currentQuestion] || null;
    q.options.forEach(option => {
        let btn = document.createElement("button");
        btn.innerText = option;
        btn.className = "optionBtn";
        btn.onclick = () => {
            userAnswers[currentQuestion] = option;
            selectedAnswer = option;
            document.querySelectorAll(".optionBtn").forEach(b => b.style.background = "#eee");
            btn.style.background = "#8bc34a";
        };
        optionsDiv.appendChild(btn);
    });
}
function submitQuiz(){
    clearInterval(timer);
    let resultHTML = "<h2>Quiz Result</h2>";
    score = 0;
    questions.forEach((q, index) => {
        let userAns = userAnswers[index];
        let correct = q.answer;
        let isCorrect = userAns === correct;
        if (isCorrect) score++;
        resultHTML += `
            <div style="margin-bottom:20px; padding:10px; border:1px solid #ccc;">
                <p><strong>Q${index + 1}: ${q.question}</strong></p>
                <p>Your Answer: 
                    <span style="color:${isCorrect ? 'green' : 'red'}">
                        ${userAns || "Not Attempted"}
                    </span>
                </p>
                <p>Correct Answer: <span style="color:green">${correct}</span></p>
                <p><strong>Explanation:</strong> ${q.explanation}</p>
            </div>
        `;
    });

    resultHTML = `<h2>Your Score: ${score} / ${questions.length}</h2>` + resultHTML;

    document.getElementById("quiz").style.display = "none";
    document.getElementById("result").innerHTML = resultHTML;

    saveHistory();
}

function PrevQuestion(){
    if(currentQuestion>1){
        currentQuestion--;
        showQuestion();
    }
}
function nextQuestion(){
    currentQuestion++;
    if(currentQuestion < questions.length){
        showQuestion();
    }else{
        submitQuiz();
    }
}
function saveHistory() {

    let history = JSON.parse(localStorage.getItem("quizHistory")) || [];

    history.push({
        score: score,
        total: questions.length,
        date: new Date().toLocaleString()
    });

    localStorage.setItem("quizHistory", JSON.stringify(history));

}

function showHistory(){
    let history = JSON.parse(localStorage.getItem("quizHistory")) || [];
    let output = "<h3>Quiz History</h3>";
    history.forEach(h => {
        output += `<p>${h.date} - Score: ${h.score}/${h.total}</p>`;
    });
    document.getElementById("result").innerHTML = output;
}