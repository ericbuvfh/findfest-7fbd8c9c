import { Fragment } from "react";
import { useNavigate } from "react-router-dom";

const TOKEN = /([#@][\p{L}\p{N}_.]{1,40})/gu;

/** Renders text with tappable #hashtags and @mentions. */
const RichText = ({ text }: { text: string }) => {
  const navigate = useNavigate();
  const parts = text.split(TOKEN);
  return (
    <>
      {parts.map((p, i) =>
        /^[#@][\p{L}\p{N}_.]+$/u.test(p) ? (
          <button
            key={i}
            type="button"
            onClick={(e) => { e.stopPropagation(); navigate(`/explore?q=${encodeURIComponent(p)}`); }}
            className="font-semibold text-link hover:underline"
          >
            {p}
          </button>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        )
      )}
    </>
  );
};

export const extractTags = (text: string) => ({
  hashtags: [...new Set((text.match(/#[\p{L}\p{N}_]+/gu) || []).map((t) => t.toLowerCase()))],
  mentions: [...new Set(text.match(/@[\p{L}\p{N}_.]+/gu) || [])],
});

export default RichText;
