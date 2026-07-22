'use client';

import { useEffect, useMemo, useState } from 'react';
import { MAX_ATTEMPTS } from '../lib/constants';

const questions = [
  {
    id: 1,
    prompt: '¿Cada cuánto tiempo ocurría un ataque de deepfake en el mundo durante 2024?',
    options: ['Cada hora', 'Cada 5 minutos', 'Cada día', 'Cada semana'],
    answer: 1,
  },
  {
    id: 2,
    prompt: 'Según el pitch, ¿cuáles son los "dos terremotos" que amenazan la confianza digital?',
    options: ['Identidad y computación cuántica', 'Inflación y regulación', 'Redes sociales y malware', 'Ciberseguridad y competencia'],
    answer: 0,
  },
  {
    id: 3,
    prompt: '¿Cuánto proyecta Deloitte que alcanzará el fraude con IA generativa en 2027?',
    options: ['US$4.000 millones', 'US$400 millones', 'US$40.000 millones', 'US$4 millones'],
    answer: 2,
  },
  {
    id: 4,
    prompt: 'Según iProov, ¿qué porcentaje de personas detecta un deepfake de alta calidad?',
    options: ['50%', '25%', '10%', '0,1%'],
    answer: 3,
  },
  {
    id: 5,
    prompt: '¿Qué publicó NIST en agosto de 2024, marcando un hito en criptografía post-cuántica?',
    options: ['Los estándares FIPS 203, 204 y 205', 'El estándar ISO 27001', 'El protocolo TLS 2.0', 'La norma GDPR'],
    answer: 0,
  },
  {
    id: 6,
    prompt: '¿Hacia qué año quedan marcados para retiro los algoritmos RSA y de curva elíptica?',
    options: ['2025', '2030', '2040', '2050'],
    answer: 1,
  },
  {
    id: 7,
    prompt: '¿Qué ley colombiana de 2025 convirtió la suplantación con IA en agravante penal?',
    options: ['Ley 1581 de 2012', 'Ley 2502 de 2025', 'Ley 1273 de 2009', 'Ley 2015 de 2020'],
    answer: 1,
  },
  {
    id: 8,
    prompt: 'Según eIDAS 2.0, ¿qué deben entregar los 27 países de la UE a cada ciudadano para fines de 2026?',
    options: ['Una billetera de identidad digital', 'Un certificado SSL', 'Una tarjeta SIM europea', 'Un pasaporte biométrico'],
    answer: 0,
  },
  {
    id: 9,
    prompt: '¿Cuáles son los tres productos que Certicámara ya construye dentro del PETI 2025-2030?',
    options: ['Certi Data, Id Wallet y Hub de Autenticación', 'Certi Cloud, Id Pay y Hub Fiscal', 'Data Lake, Blockchain ID y Firewall Hub', 'Certi Chat, Id Score y Hub Legal'],
    answer: 0,
  },
  {
    id: 10,
    prompt: '¿Cuáles son las dos apuestas que la GPI recomienda priorizar en el tercer trimestre de 2026?',
    options: ['Wallet de Identidad Digital y PKI como Servicio', 'PKI Híbrida Post-Cuántica y Anti-Suplantación con IA', 'Certi Data y Hub de Autenticación', 'Blockchain y Metaverso'],
    answer: 1,
  },
];

const initialForm = { name: '', company: '', role: '' };

export default function HomePage() {
  const [form, setForm] = useState(initialForm);
  const [registered, setRegistered] = useState(false);
  const [activePlayer, setActivePlayer] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isLocked, setIsLocked] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [timeLeft, setTimeLeft] = useState(20);
  const [finished, setFinished] = useState(false);
  const [currentScore, setCurrentScore] = useState(0);
  const [resultSummary, setResultSummary] = useState(null);
  const [formMessage, setFormMessage] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadLeaderboard() {
      try {
        const res = await fetch('/api/leaderboard');
        const data = await res.json();
        if (!cancelled) setParticipants(data.participants || []);
      } catch {
        // Deja el último estado conocido si falla una actualización puntual.
      }
    }

    loadLeaderboard();
    const interval = window.setInterval(loadLeaderboard, 5000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (!registered || finished || isLocked) return;
    const countdown = window.setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => window.clearInterval(countdown);
  }, [registered, finished, isLocked, questionIndex]);

  useEffect(() => {
    if (timeLeft <= 0 && registered && !finished && !isLocked) {
      setFeedback('Se acabó el tiempo.');
      setIsLocked(true);
      window.setTimeout(() => {
        finishAttempt();
      }, 900);
    }
  }, [timeLeft, registered, finished, isLocked]);

  useEffect(() => {
    if (registered) {
      setTimeLeft(20);
      setSelectedOption(null);
      setFeedback('');
      setIsLocked(false);
    }
  }, [questionIndex, registered]);

  const currentQuestion = questions[questionIndex];
  const progressPercent = ((questionIndex + 1) / questions.length) * 100;
  const leaderboard = useMemo(() => {
    return [...participants].sort((a, b) => b.score - a.score).slice(0, 10);
  }, [participants]);

  function startGame(player) {
    setActivePlayer(player);
    setParticipants((prev) => {
      const filtered = prev.filter((item) => item.id !== player.id);
      return [player, ...filtered];
    });
    setRegistered(true);
    setFinished(false);
    setQuestionIndex(0);
    setSelectedOption(null);
    setIsLocked(false);
    setFeedback('');
    setResultSummary(null);
    setCurrentScore(0);
    setTimeLeft(20);
    setForm(initialForm);
    setFormMessage('');
  }

  async function registerAttempt({ name, company, role }) {
    try {
      const res = await fetch('/api/leaderboard/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, company, role }),
      });
      const data = await res.json();

      if (!res.ok) {
        setFormMessage(data.error || 'No se pudo iniciar la trivia.');
        return;
      }

      startGame(data.player);
    } catch {
      setFormMessage('No se pudo conectar con el servidor. Intenta de nuevo.');
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    const trimmedName = form.name.trim();
    if (!trimmedName) return;

    registerAttempt({
      name: trimmedName,
      company: form.company.trim(),
      role: form.role.trim(),
    });
  }

  async function finishAttempt() {
    const scoreForAttempt = currentScore;
    setFinished(true);
    setFeedback('¡Ronda finalizada!');

    const fallbackBestScore = Math.max(activePlayer?.score ?? 0, scoreForAttempt);

    try {
      const res = await fetch('/api/leaderboard/finish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: activePlayer?.id, score: scoreForAttempt }),
      });
      const data = await res.json();

      if (res.ok && data.player) {
        setActivePlayer(data.player);
        setParticipants((prev) =>
          prev.map((player) => (player.id === data.player.id ? data.player : player))
        );
        setResultSummary({
          attempt: data.player.attempts ?? 1,
          score: scoreForAttempt,
          bestScore: data.player.score,
        });
        return;
      }
    } catch {
      // Si falla la sincronización, igual mostramos el resultado local del intento.
    }

    setResultSummary({
      attempt: activePlayer?.attempts ?? 1,
      score: scoreForAttempt,
      bestScore: fallbackBestScore,
    });
  }

  function handleAnswer(optionIndex) {
    if (isLocked || !activePlayer) return;

    const correct = optionIndex === currentQuestion.answer;
    setIsLocked(true);
    setSelectedOption(optionIndex);
    setFeedback(correct ? '¡Correcto!' : 'No fue esa, pero sigue así.');

    playTone(correct ? 880 : 220, 0.16);

    if (correct) {
      setCurrentScore((prev) => prev + 1);
    }

    window.setTimeout(() => {
      if (questionIndex >= questions.length - 1) {
        finishAttempt();
      } else {
        setQuestionIndex((prev) => prev + 1);
      }
    }, 900);
  }

  function playTone(frequency, duration) {
    if (typeof window === 'undefined') return;
    const context = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = context.createOscillator();
    const gainNode = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gainNode.gain.value = 0.08;
    oscillator.connect(gainNode);
    gainNode.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration);
    setTimeout(() => context.close(), duration * 1000 + 50);
  }

  function startNextAttempt() {
    if (!activePlayer || activePlayer.attempts >= MAX_ATTEMPTS) return;
    registerAttempt({
      name: activePlayer.name,
      company: activePlayer.company,
      role: activePlayer.role,
    });
  }

  return (
    <main className="page-shell" style={styles.page}>
      <div style={styles.orbOne} />
      <div style={styles.orbTwo} />
      <section className="hero-grid" style={styles.hero}>
        <div style={styles.heroCopy}>
          <div style={styles.brandRow}>
            <div style={styles.logoFrame}>
              <img
                src="/logo_certicamara.png"
                onError={(e) => {
                  e.currentTarget.src = '/certicamara-logo.svg';
                }}
                alt="Logo Certicámara"
                style={styles.logo}
              />
            </div>
            <span style={styles.brandTag}>Certiencuentro 2026</span>
          </div>
          <h1 style={styles.title}>Trivia interactiva de innovación</h1>
          <p style={styles.subtitle}>
            Registra a tu participante, responde preguntas en tiempo real y compite por el top del scoreboard.
          </p>
          <div style={styles.infoBox}>
            <p style={styles.infoTitle}>Reglas del juego</p>
            <ul style={styles.infoList}>
              <li>Solo podrás jugar hasta 2 veces.</li>
              <li>Se conserva la mejor puntuación de tus intentos.</li>
              <li>El resultado anterior se reemplaza automáticamente.</li>
            </ul>
          </div>
        </div>

        <div className="card-shell" style={styles.card}>
          {!registered ? (
            <form onSubmit={handleSubmit} style={styles.form}>
              <h2 style={styles.cardTitle}>Regístrate y haz parte del top 5 de los que están en la ola de la innovación &quot;Certi&quot;</h2>
              {formMessage ? <p style={styles.formMessage}>{formMessage}</p> : null}
              <label style={styles.label}>
                Nombre
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  style={styles.input}
                  placeholder="Tu nombre"
                />
              </label>
              <label style={styles.label}>
                Área
                <input
                  value={form.company}
                  onChange={(e) => setForm({ ...form, company: e.target.value })}
                  style={styles.input}
                  placeholder="Área"
                />
              </label>
              <label style={styles.label}>
                Rol
                <input
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  style={styles.input}
                  placeholder="Cargo o rol"
                />
              </label>
              <button type="submit" style={styles.primaryButton}>Comenzar trivia</button>
            </form>
          ) : (
            <div>
              <div style={styles.statusRow}>
                <span style={styles.pill}>Jugador: {activePlayer?.name}</span>
                <span style={styles.pill}>Intento: {activePlayer?.attempts}/{MAX_ATTEMPTS}</span>
              </div>

              {!finished ? (
                <>
                  <div style={styles.metaRow}>
                    <span style={styles.metaChip}>Pregunta {questionIndex + 1} de {questions.length}</span>
                    <span style={styles.metaChip}>Puntaje: {currentScore}</span>
                  </div>
                  <div style={styles.progressBar}>
                    <div style={{ ...styles.progressFill, width: `${(timeLeft / 20) * 100}%` }} />
                  </div>
                  <div style={styles.progressLabelRow}>
                    <span style={styles.timer}>Tiempo restante: {timeLeft}s</span>
                    <span style={styles.progressText}>{Math.round(progressPercent)}% del recorrido</span>
                  </div>

                  <h2 style={styles.cardTitle}>{currentQuestion.prompt}</h2>
                  <div style={styles.optionsGrid}>
                    {currentQuestion.options.map((option, index) => {
                      const isSelected = selectedOption === index;
                      return (
                        <button
                          key={option}
                          onClick={() => handleAnswer(index)}
                          disabled={isLocked}
                          style={{ ...styles.optionButton, ...(isSelected ? styles.selectedOption : {}) }}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>

                  {feedback ? <p style={styles.feedback}>{feedback}</p> : null}
                </>
              ) : (
                <div style={styles.resultCard}>
                  <p style={styles.resultLabel}>Resultado final</p>
                  <h3 style={styles.resultScore}>{resultSummary?.score ?? 0}/{questions.length}</h3>
                  <p style={styles.resultText}>Tu mejor puntuación registrada: {activePlayer?.score ?? 0}/{questions.length}</p>
                  <p style={styles.resultText}>Intento {resultSummary?.attempt ?? 0}/{MAX_ATTEMPTS}</p>
                  {formMessage ? <p style={styles.formMessage}>{formMessage}</p> : null}
                  {activePlayer?.attempts < MAX_ATTEMPTS ? (
                    <button onClick={startNextAttempt} style={styles.secondaryButton}>
                      Intentar otra vez
                    </button>
                  ) : (
                    <p style={styles.resultText}>Has utilizado tus 2 oportunidades.</p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      <section style={styles.scoreboard}>
        <div style={styles.scoreboardHeader}>
          <h3 style={styles.scoreboardTitle}>Scoreboard en vivo</h3>
          <span style={styles.scoreboardHint}>
            Top 10 · mejor puntuación de cada participante{participants.length > 0 ? ` · ${participants.length} registrados` : ''}
          </span>
        </div>
        {leaderboard.length === 0 ? (
          <p style={styles.emptyState}>Aún no hay participantes registrados.</p>
        ) : (
          <ol style={styles.list}>
            {leaderboard.map((player, index) => (
              <li key={player.id} style={styles.listItem}>
                <span>{index + 1}. {player.name}</span>
                <strong style={styles.listScore}>{player.score} pts</strong>
              </li>
            ))}
          </ol>
        )}
      </section>
    </main>
  );
}

const styles = {
  page: {
    position: 'relative',
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #061b2f 0%, #0a3f6a 45%, #1264b4 100%)',
    overflow: 'hidden',
  },
  orbOne: {
    position: 'absolute',
    top: '-80px',
    right: '-60px',
    width: '260px',
    height: '260px',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(247,201,72,0.25), transparent 70%)',
    filter: 'blur(12px)',
  },
  orbTwo: {
    position: 'absolute',
    bottom: '40px',
    left: '-60px',
    width: '220px',
    height: '220px',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(30,114,200,0.24), transparent 72%)',
    filter: 'blur(10px)',
  },
  hero: {
    display: 'grid',
    gap: '24px',
    alignItems: 'start',
    maxWidth: '1200px',
    margin: '0 auto',
  },
  heroCopy: {
    padding: '24px 0',
  },
  brandRow: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: '10px',
    marginBottom: '16px',
  },
  logoFrame: {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '10px 18px',
    borderRadius: '14px',
    background: 'rgba(255,255,255,0.95)',
    boxShadow: '0 10px 24px rgba(0,0,0,0.16)',
  },
  logo: {
    height: '34px',
    width: 'auto',
    display: 'block',
  },
  brandTag: {
    color: '#f7c948',
    textTransform: 'uppercase',
    letterSpacing: '0.25em',
    fontWeight: 700,
    fontSize: '0.78rem',
  },
  title: {
    fontSize: 'clamp(2rem, 4vw, 3.2rem)',
    margin: '0 0 12px',
    lineHeight: 1.2,
    color: '#f7f7ff',
  },
  subtitle: {
    fontSize: '1.05rem',
    color: '#d6e4ff',
    lineHeight: 1.6,
    maxWidth: '620px',
  },
  infoBox: {
    marginTop: '20px',
    padding: '16px 18px',
    background: 'rgba(255,255,255,0.08)',
    backdropFilter: 'blur(16px)',
    borderRadius: '16px',
    border: '1px solid rgba(255,255,255,0.16)',
    boxShadow: '0 18px 40px rgba(0,0,0,0.12)',
  },
  infoTitle: {
    margin: '0 0 8px',
    color: '#f7c948',
    fontWeight: 700,
  },
  infoList: {
    margin: 0,
    paddingLeft: '18px',
    color: '#e7ecff',
    display: 'grid',
    gap: '6px',
  },
  card: {
    background: 'rgba(6, 23, 42, 0.82)',
    border: '1px solid rgba(247, 201, 72, 0.24)',
    borderRadius: '24px',
    boxShadow: '0 24px 60px rgba(0, 0, 0, 0.3)',
    backdropFilter: 'blur(18px)',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  cardTitle: {
    margin: '0 0 8px',
    fontSize: '1.25rem',
    color: '#ffffff',
  },
  formMessage: {
    margin: 0,
    color: '#f7c948',
    fontSize: '0.95rem',
  },
  label: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    fontSize: '0.95rem',
    color: '#ecf4ff',
  },
  input: {
    borderRadius: '12px',
    border: '1px solid rgba(255,255,255,0.2)',
    background: '#0f1930',
    color: '#fff',
    padding: '12px 14px',
  },
  primaryButton: {
    marginTop: '8px',
    border: 'none',
    borderRadius: '999px',
    padding: '12px 16px',
    background: 'linear-gradient(135deg, #f7c948, #1e72c8)',
    color: '#fff',
    fontWeight: 700,
    cursor: 'pointer',
  },
  secondaryButton: {
    marginTop: '12px',
    border: '1px solid #f7c948',
    borderRadius: '999px',
    padding: '10px 14px',
    background: 'transparent',
    color: '#f7c948',
    cursor: 'pointer',
  },
  statusRow: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: '10px',
    marginBottom: '12px',
    flexWrap: 'wrap',
  },
  metaRow: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: '10px',
    marginBottom: '10px',
    flexWrap: 'wrap',
  },
  metaChip: {
    padding: '6px 10px',
    borderRadius: '999px',
    background: 'rgba(247,201,72,0.16)',
    color: '#f7c948',
    fontSize: '0.84rem',
    fontWeight: 700,
  },
  pill: {
    background: '#142449',
    padding: '8px 10px',
    borderRadius: '999px',
    fontSize: '0.9rem',
    color: '#f5f8ff',
  },
  progressBar: {
    width: '100%',
    height: '10px',
    background: '#1b2b4b',
    borderRadius: '999px',
    overflow: 'hidden',
    marginBottom: '8px',
  },
  progressFill: {
    height: '100%',
    background: 'linear-gradient(90deg, #1e72c8, #f7c948)',
    transition: 'width 0.3s ease',
  },
  progressLabelRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '12px',
    flexWrap: 'wrap',
    gap: '8px',
  },
  timer: {
    margin: 0,
    color: '#6ee7f9',
    fontWeight: 700,
  },
  progressText: {
    color: '#d6e4ff',
    fontSize: '0.92rem',
  },
  optionsGrid: {
    display: 'grid',
    gap: '10px',
    marginTop: '12px',
  },
  optionButton: {
    textAlign: 'left',
    borderRadius: '14px',
    padding: '12px 14px',
    border: '1px solid rgba(255,255,255,0.16)',
    background: 'linear-gradient(135deg, rgba(17,28,54,0.96), rgba(22,40,74,0.96))',
    color: '#fff',
    cursor: 'pointer',
    transition: 'transform 0.2s ease, border-color 0.2s ease',
  },
  selectedOption: {
    background: 'linear-gradient(135deg, rgba(30,114,200,0.35), rgba(247,201,72,0.2))',
    borderColor: '#6ee7f9',
    transform: 'translateY(-2px)',
  },
  feedback: {
    marginTop: '12px',
    color: '#93f1ff',
    fontWeight: 700,
  },
  resultCard: {
    padding: '16px',
    borderRadius: '16px',
    background: 'rgba(247, 201, 72, 0.12)',
    border: '1px solid rgba(247, 201, 72, 0.25)',
  },
  resultLabel: {
    margin: '0 0 8px',
    color: '#f7c948',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.18em',
    fontSize: '0.8rem',
  },
  resultScore: {
    margin: '0 0 8px',
    color: '#ffffff',
    fontSize: '2rem',
  },
  resultText: {
    margin: '0 0 8px',
    color: '#e7ecff',
  },
  scoreboard: {
    maxWidth: '1200px',
    margin: '24px auto 0',
    background: 'rgba(6, 23, 42, 0.82)',
    borderRadius: '24px',
    padding: '20px 24px',
    border: '1px solid rgba(247, 201, 72, 0.2)',
    backdropFilter: 'blur(16px)',
  },
  scoreboardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '12px',
    flexWrap: 'wrap',
    gap: '8px',
  },
  scoreboardTitle: {
    margin: 0,
    fontSize: '1.1rem',
    color: '#ffffff',
  },
  scoreboardHint: {
    color: '#9ab2e9',
    fontSize: '0.95rem',
  },
  list: {
    paddingLeft: '18px',
    margin: 0,
    display: 'grid',
    gap: '10px',
  },
  listItem: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: '10px',
    padding: '10px 12px',
    borderRadius: '12px',
    background: '#12204a',
    color: '#f5f8ff',
  },
  listScore: {
    flexShrink: 0,
    whiteSpace: 'nowrap',
  },
  emptyState: {
    color: '#cdd7f3',
    margin: 0,
  },
};
