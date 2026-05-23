// CosmoVoyage: Cadet Academy Aptitude Quiz module

const quizQuestions = [
  {
    id: 1,
    question: "What is the escape velocity required to leave Mars' gravity surface?",
    options: [
      { text: "11.2 km/s (Earth escape velocity)", value: "a" },
      { text: "5.0 km/s (Mars escape velocity)", value: "b", correct: true },
      { text: "2.4 km/s (Lunar escape velocity)", value: "c" }
    ]
  },
  {
    id: 2,
    question: "How thick is Jupiter's moon Europa's outer icy crust estimated to be?",
    options: [
      { text: "1 to 2 kilometers", value: "a" },
      { text: "15 to 25 kilometers", value: "b", correct: true },
      { text: "100 to 150 kilometers", value: "c" }
    ]
  },
  {
    id: 3,
    question: "Titan's surface pressure is closest to how many times Earth's atmospheric pressure?",
    options: [
      { text: "0.5 times (thin density)", value: "a" },
      { text: "1.5 times (dense golden atmosphere)", value: "b", correct: true },
      { text: "10.0 times (extreme crushing depth)", value: "c" }
    ]
  }
];

export function initAcademyQuiz(showToast, promoteCadetRank) {
  const quizBtn = document.getElementById('quiz-btn');
  const quizModal = document.getElementById('quiz-modal');
  const quizCloseBtn = document.getElementById('quiz-close-btn');
  const quizForm = document.getElementById('academy-quiz-form');
  const quizQuestionsContainer = document.getElementById('quiz-questions-container');

  if (!quizBtn || !quizModal || !quizForm) return;

  // 1. Open Quiz Modal
  quizBtn.addEventListener('click', () => {
    renderQuestions();
    quizModal.showModal();
  });

  // 2. Close Modal
  quizCloseBtn.addEventListener('click', () => {
    quizModal.close();
  });

  // Close modal if clicking outside bounds
  quizModal.addEventListener('click', (e) => {
    const rect = quizModal.getBoundingClientRect();
    const isInDialog = (
      rect.top <= e.clientY && e.clientY <= rect.top + rect.height &&
      rect.left <= e.clientX && e.clientX <= rect.left + rect.width
    );
    if (!isInDialog) {
      quizModal.close();
    }
  });

  // 3. Render Questions
  function renderQuestions() {
    quizQuestionsContainer.innerHTML = quizQuestions.map((q, qIdx) => `
      <div class="quiz-question-card">
        <h4 class="quiz-question-title">${qIdx + 1}. ${q.question}</h4>
        <div class="quiz-options-grid">
          ${q.options.map(opt => `
            <label class="quiz-option-label">
              <input type="radio" name="q-${q.id}" value="${opt.value}" required />
              <span class="quiz-option-text">${opt.text}</span>
            </label>
          `).join('')}
        </div>
      </div>
    `).join('');

    // Bind event listeners to visual option select styles
    const labels = quizQuestionsContainer.querySelectorAll('.quiz-option-label');
    labels.forEach(label => {
      label.addEventListener('click', () => {
        const input = label.querySelector('input');
        const name = input.getAttribute('name');
        
        // Remove selected class from sibling options
        const siblings = quizQuestionsContainer.querySelectorAll(`input[name="${name}"]`);
        siblings.forEach(sib => {
          sib.closest('.quiz-option-label').classList.remove('selected');
        });

        label.classList.add('selected');
      });
    });
  }

  // 4. Submit Handlers
  quizForm.addEventListener('submit', (e) => {
    e.preventDefault();

    let correctCount = 0;
    let unanswered = false;

    quizQuestions.forEach(q => {
      const selected = quizForm.querySelector(`input[name="q-${q.id}"]:checked`);
      if (!selected) {
        unanswered = true;
        return;
      }
      
      const opt = q.options.find(o => o.value === selected.value);
      if (opt && opt.correct) {
        correctCount++;
      }
    });

    if (unanswered) {
      showToast("Aptitude test incomplete. Please select answers for all questions.", "error");
      return;
    }

    if (correctCount === quizQuestions.length) {
      showToast("Aptitude Test Passed! Perfect Score 3/3. Rank promoted to Stellar Commander.", "success");
      
      // Update Rank badge and stats
      promoteCadetRank();
      
      quizModal.close();
      quizForm.reset();
    } else {
      showToast(`Aptitude Test Failed. Score: ${correctCount}/${quizQuestions.length}. Review exoplanet flight logs and retry.`, "error");
    }
  });
}
