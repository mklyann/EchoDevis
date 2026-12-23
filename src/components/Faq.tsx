export default function Faq({ questions }: { questions: [string, string][] }) {
  return (
    <section className="faq" id="questions">
      <h2>Questions fréquentes</h2>
      <div>
        {questions.map(([question, reponse]) => (
          <details key={question} className="bloc">
            <summary>{question}</summary>
            <p>{reponse}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
