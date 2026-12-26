/** The checkbox under the password field(s): one for all of a form's password fields. */
const ShowPassword = ({ on, onChange }) => (
  <div className="show-password">
    <label className="remember">
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} />
      <span className="box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2"><path d="M20 6 9 17l-5-5" /></svg></span>
      Show password
    </label>
  </div>
);

export default ShowPassword;
