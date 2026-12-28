/** What companies do one after another, each step running into the next. steps: [{ name, tone, value, text }]. */
const Steps = ({ steps }) => (
  <div className="card-body steps">
    {steps.map((step) => (
      <div key={step.name} className={`step ${step.tone}`}>
        <div className="step-head">
          <span className="step-value">{step.value}</span>
          <span className="step-name"><i className={`dot ${step.tone}`} />{step.name}</span>
        </div>
        <p>{step.text}</p>
      </div>
    ))}
  </div>
);

export default Steps;
