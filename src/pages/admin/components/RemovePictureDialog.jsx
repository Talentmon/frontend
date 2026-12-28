import ReasonDialog from './ReasonDialog';

/** Takes a company's logo or a candidate's photo off Talentmon (`what`). `reader`: who put it there, and is told why. */
const RemovePictureDialog = ({ what, whose, reader, more, remove, onClose, onDone }) => (
  <ReasonDialog
    icon="ImageOff"
    title={`Remove ${whose}’s ${what}?`}
    text={[`For a picture that breaks the Terms. It is deleted for good${more ? `, ${more}` : ''}. They can upload another one.`]}
    readBy={`${reader} reads it in the bell`}
    placeholder="The picture isn’t yours to use."
    confirmLabel={`Remove the ${what}`}
    busyLabel="Removing…"
    failed={`Could not remove the ${what}. Please try again.`}
    action={remove}
    onDone={onDone}
    onClose={onClose}
  />
);

export default RemovePictureDialog;
