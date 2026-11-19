import { useEffect, useId, useRef, useState } from "react";
import { FiMaximize2, FiX } from "react-icons/fi";
import ResponsivePicture from "./ResponsivePicture";
import { projectsCopy } from "../lib/projects-copy.js";

export default function ProjectPhotos({ images, locale }) {
  const copy = projectsCopy(locale);
  const [active, setActive] = useState(0);
  const [enhanced, setEnhanced] = useState(false);
  const dialog = useRef(null);
  const opener = useRef(null);
  const titleId = useId();
  useEffect(() => { setEnhanced(typeof dialog.current?.showModal === "function"); }, []);
  function open(index, event) {
    opener.current = event.currentTarget;
    setActive(index);
    dialog.current.showModal();
  }
  function close() { dialog.current.close(); }
  function restoreFocus() { opener.current?.focus(); }
  useEffect(() => {
    const previous = document.body.style.overflow;
    const element = dialog.current;
    const observer = new MutationObserver(() => { document.body.style.overflow = element.open ? "hidden" : previous; });
    observer.observe(element, { attributes: true, attributeFilter: ["open"] });
    return () => { observer.disconnect(); document.body.style.overflow = previous; };
  }, []);
  const current = images[active];
  return (
    <section className="project-photos" aria-label={copy.gallery}>
      <div className="project-photo-grid">
        {images.map((image, index) => (
          <figure className={image.cover ? "project-photo is-cover" : "project-photo"} key={image.base}>
            <div className="project-photo-frame">
              <ResponsivePicture source={image} alt={image.alt} priority={image.cover}
                sizes={image.cover ? "(max-width: 1280px) calc(100vw - 40px), 1240px" : "(max-width: 639px) calc(100vw - 40px), 600px"} />
              {enhanced ? <button type="button" className="project-photo-zoom" onClick={(event) => open(index, event)}
                aria-label={copy.enlarge + " — " + image.alt}><FiMaximize2 aria-hidden="true" /><span>{copy.enlarge}</span></button> : null}
            </div>
            {image.caption ? <figcaption>{image.caption}</figcaption> : null}
          </figure>
        ))}
      </div>
      <dialog className="project-lightbox" ref={dialog} aria-labelledby={titleId} onClose={restoreFocus}
        onClick={(event) => { if (event.target === dialog.current) close(); }}>
        <div className="project-lightbox-content">
          <header>
            <p id={titleId}>{copy.gallery}</p>
            <button type="button" autoFocus className="project-lightbox-close" onClick={close} aria-label={copy.close}><FiX aria-hidden="true" /></button>
          </header>
          <img src={current.fallback} alt={current.alt} width={current.width} height={current.height} />
          <p className="project-lightbox-caption">{current.caption || current.alt}</p>
          <a className="project-lightbox-full" href={current.fallback} target="_blank" rel="noopener noreferrer">{copy.fullSize}</a>
          {images.length > 1 ? <div className="project-lightbox-controls">
            <button type="button" disabled={active === 0} onClick={() => setActive(active - 1)}>{copy.previous}</button>
            <span aria-live="polite">{copy.image} {active + 1} {copy.of} {images.length}</span>
            <button type="button" disabled={active === images.length - 1} onClick={() => setActive(active + 1)}>{copy.next}</button>
          </div> : null}
        </div>
      </dialog>
    </section>
  );
}
