import { jsx } from "preact/jsx-runtime";

export const NoteSubtitle = () => {
  const Subtitle = ({ fileData }) =>
    fileData.noteSubtitle ? jsx("p", { class: "note-subtitle", children: fileData.noteSubtitle }) : null;
  Subtitle.css = `
.note-subtitle {
  margin: 0.3rem 0 0;
  font-family: var(--headerFont);
  font-size: 1.1rem;
  line-height: 1.4;
  color: var(--darkgray);
}`;
  return Subtitle;
};
