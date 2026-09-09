import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Renderiza a loja dentro de um iframe para que as regras responsivas
 * reajam à largura escolhida (telemóvel, tablet ou computador).
 */
export function PreviewFrame({
  width,
  height = "70vh",
  children,
}: {
  width: number | string;
  height?: string;
  children: ReactNode;
}) {
  const [frame, setFrame] = useState<HTMLIFrameElement | null>(null);
  const [body, setBody] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (!frame) return;
    const doc = frame.contentDocument;
    if (!doc) return;
    doc.head.innerHTML = "";
    document.querySelectorAll('style, link[rel="stylesheet"]').forEach((node) => {
      doc.head.appendChild(node.cloneNode(true));
    });
    doc.body.style.margin = "0";
    setBody(doc.body);
  }, [frame]);

  return (
    <>
      <iframe
        ref={setFrame}
        title="Pré-visualização da loja"
        className="mx-auto block rounded-xl border border-border bg-background shadow-sm"
        style={{ width, height, maxWidth: "100%" }}
      />
      {body ? createPortal(children, body) : null}
    </>
  );
}
