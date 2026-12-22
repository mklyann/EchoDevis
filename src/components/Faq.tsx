export default function Faq({ questions }: { questions: [string, string][] }) {
  return (
    <section className="faq">
      <h2>Questions fréquentes</h2>
      {questions.map(([question, reponse]) => (
        <div key={question}>
          <h3>{question}</h3>
          <p>{reponse}</p>
        </div>
      ))}
    </section>
  );
}
