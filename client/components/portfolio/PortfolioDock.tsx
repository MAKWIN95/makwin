import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  AlignLeft, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, Contrast, Eye, EyeOff, FileUp, Globe, Image as ImageIcon, Images, Link2,
  ListOrdered, Lock, Pencil, Plus, Quote as QuoteIcon, Send, Trash2, UserRound,
} from 'lucide-react';
import { artColor } from '@/lib/art-color';
import { inertIf } from '@/lib/inert';
import { smallUrl } from '@/lib/small-photo';
import {
  ACCENTS, ACCENT_LABELS, LOOKS, SECTION_INFO, SIZES, lookOf, workPicture,
  type LookId, type PortfolioDesign, type PortfolioVisibility, type Section, type SectionType, type WorkSize,
} from '@/lib/portfolio';
import { sizeOf } from '@/lib/wall';
import type { Hung } from './WorkArt';

export type DockMode = 'home' | 'look' | 'add';
type Panel = DockMode | 'work' | 'section';

const SIZE_TEXT: Record<WorkSize, { es: string; en: string }> = { s: { es: 'Pequeña', en: 'Small' }, m: { es: 'Mediana', en: 'Medium' }, l: { es: 'Grande', en: 'Large' } };

const PART_ICONS: Record<SectionType, typeof AlignLeft> = {
  works: Images, text: AlignLeft, entries: ListOrdered, files: FileUp, links: Link2, quotes: QuoteIcon, about: UserRound,
};
const PARTS: SectionType[] = ['entries', 'files', 'links', 'quotes', 'text', 'about'];

interface Props {
  es: boolean;
  mode: DockMode;
  onMode: (mode: DockMode) => void;
  visibility: PortfolioVisibility;
  design: PortfolioDesign;
  onDesign: (design: PortfolioDesign) => void;
  onShare: () => void;
  /** Works for the wall: chosen among theirs, or a new series apart. */
  onWorks: (apart: boolean) => void;
  hasWall: boolean;
  onAdd: (type: SectionType) => void;
  onCover: () => void;
  work: { hung: Hung; first: boolean; last: boolean } | null;
  onSize: (size: WorkSize) => void;
  onStep: (step: -1 | 1) => void;
  onName: () => void;
  onRemoveWork: () => void;
  section: { section: Section; first: boolean; last: boolean } | null;
  onMoveSection: (step: -1 | 1) => void;
  onHideSection: () => void;
  onRemoveSection: () => void;
  onDone: () => void;
  /** Their pictures, to take a colour from. */
  pictures: string[];
}

/**
 * The only bar there is. It turns into what is needed (the sizes of the work just touched,
 * the looks, the parts to add) and never covers or darkens the page that is changing.
 */
export default function PortfolioDock(props: Props) {
  const { es, mode, onMode, work, section, onDone } = props;
  const panel: Panel = work ? 'work' : section ? 'section' : mode;
  const box = useRef<HTMLDivElement>(null);
  const [writing, setWriting] = useState(false);

  // What was last open keeps its content while it fades away.
  const lastWork = useRef(work);
  if (work) lastWork.current = work;
  const lastSection = useRef(section);
  if (section) lastSection.current = section;

  useLayoutEffect(() => {
    const bar = box.current;
    const open = bar?.querySelector<HTMLElement>(`[data-panel="${panel}"]`);
    if (!bar || !open) return;
    const fit = () => { bar.style.height = `${open.offsetHeight}px`; };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(open);
    return () => watch.disconnect();
  }, [panel]);

  // With the phone's keyboard open the bar steps aside, so what is being written is seen.
  useEffect(() => {
    if (!window.matchMedia('(pointer: coarse)').matches) return;
    const isText = (target: EventTarget | null) => target instanceof HTMLElement && target.matches('textarea, input:not([type=range]):not([type=file])');
    const into = (event: FocusEvent) => { if (isText(event.target)) setWriting(true); };
    const out = (event: FocusEvent) => { if (!isText(event.relatedTarget)) setWriting(false); };
    document.addEventListener('focusin', into);
    document.addEventListener('focusout', out);
    return () => { document.removeEventListener('focusin', into); document.removeEventListener('focusout', out); };
  }, []);

  const Panelled = (id: Panel, children: ReactNode) => (
    <div key={id} className="pf-panel" data-panel={id} data-on={panel === id || undefined} {...inertIf(panel !== id)}>{children}</div>
  );
  const done = <button type="button" className="pf-panel-done ios-press" onClick={onDone}>{es ? 'Listo' : 'Done'}</button>;

  const Seen = props.visibility === 'public' ? Globe : props.visibility === 'link' ? Link2 : Lock;
  const w = lastWork.current;
  const s = lastSection.current;

  return (
    <div className="pf-dock2" data-away={writing || undefined} data-keep="">
      <div ref={box} className="pf-dock2-bar">
        {Panelled('home', (
          <div className="pf-panel-row">
            <DockTile icon={<Plus />} label={es ? 'Añadir' : 'Add'} onClick={() => onMode('add')} />
            <DockTile icon={<Contrast />} label={es ? 'Aspecto' : 'Look'} onClick={() => onMode('look')} />
            <DockTile icon={<><Send /><Seen className="pf-dock2-seen" /></>} label={es ? 'Enviar' : 'Send'} onClick={props.onShare} />
          </div>
        ))}

        {Panelled('add', (
          <>
            <div className="pf-panel-head"><span>{es ? '¿Qué quieres añadir?' : 'What do you want to add?'}</span>{done}</div>
            <div className="pf-panel-grid">
              <DockTile icon={<Images />} label={es ? 'Obras' : 'Works'} onClick={() => props.onWorks(false)} />
              {props.hasWall && <DockTile icon={<Plus />} label={es ? 'Otra serie' : 'New series'} onClick={() => props.onWorks(true)} />}
              {PARTS.map((type) => {
                const Icon = PART_ICONS[type];
                return <DockTile key={type} icon={<Icon />} label={es ? SECTION_INFO[type].es : SECTION_INFO[type].en} onClick={() => props.onAdd(type)} />;
              })}
              <DockTile icon={<ImageIcon />} label={es ? 'Portada' : 'Cover'} onClick={props.onCover} />
            </div>
          </>
        ))}

        {Panelled('look', (
          <>
            <div className="pf-panel-head"><span>{es ? 'Cambia al momento' : 'Changes at once'}</span>{done}</div>
            <Looks es={es} open={panel === 'look'} design={props.design} onDesign={props.onDesign} pictures={props.pictures} />
          </>
        ))}

        {Panelled('work', w && (
          <>
            <div className="pf-panel-head">
              <button type="button" className="pf-panel-name ios-press" onClick={props.onName} aria-label={es ? 'Cambiar el nombre' : 'Change the name'}>
                <span>{w.hung.item.title || w.hung.work.title}</span><Pencil />
              </button>
              <button type="button" className="pf-panel-step ios-press" disabled={w.first} onClick={() => props.onStep(-1)} aria-label={es ? 'Poner antes' : 'Move before'}><ArrowLeft /></button>
              <button type="button" className="pf-panel-step ios-press" disabled={w.last} onClick={() => props.onStep(1)} aria-label={es ? 'Poner después' : 'Move after'}><ArrowRight /></button>
              {done}
            </div>
            <div className="pf-panel-row" role="group" aria-label={es ? 'Tamaño' : 'Size'}>
              {SIZES.map((size) => (
                <button key={size} type="button" className="pf-dock2-tile pf-size" aria-pressed={sizeOf(w.hung.item) === size} onClick={() => props.onSize(size)}>
                  <span className="pf-size-mark" data-size={size} aria-hidden="true" />
                  <span>{es ? SIZE_TEXT[size].es : SIZE_TEXT[size].en}</span>
                </button>
              ))}
              <DockTile icon={<Trash2 />} label={es ? 'Quitar' : 'Remove'} onClick={props.onRemoveWork} />
            </div>
          </>
        ))}

        {Panelled('section', s && (
          <>
            <div className="pf-panel-head"><span className="truncate">{s.section.title || (es ? 'Sin título' : 'No title')}</span>{done}</div>
            <div className="pf-panel-row">
              <DockTile icon={<ArrowUp />} label={es ? 'Subir' : 'Up'} disabled={s.first} onClick={() => props.onMoveSection(-1)} />
              <DockTile icon={<ArrowDown />} label={es ? 'Bajar' : 'Down'} disabled={s.last} onClick={() => props.onMoveSection(1)} />
              <DockTile icon={s.section.hidden ? <Eye key="on" className="icon-pop" /> : <EyeOff key="off" className="icon-pop" />} label={s.section.hidden ? (es ? 'Mostrar' : 'Show') : (es ? 'Ocultar' : 'Hide')} onClick={props.onHideSection} />
              <DockTile icon={<Trash2 />} label={es ? 'Quitar' : 'Remove'} onClick={props.onRemoveSection} />
            </div>
          </>
        ))}
      </div>
    </div>
  );
}

function DockTile({ icon, label, onClick, disabled }: { icon: ReactNode; label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" className="pf-dock2-tile" disabled={disabled} onClick={onClick}>
      <span className="pf-dock2-icon">{icon}</span>
      <span>{label}</span>
    </button>
  );
}

function Looks({ es, open, design, onDesign, pictures }: { es: boolean; open: boolean; design: PortfolioDesign; onDesign: (design: PortfolioDesign) => void; pictures: string[] }) {
  const [colors, setColors] = useState<string[]>([]);
  const key = pictures.slice(0, 8).join('|');
  useEffect(() => {
    if (!open || !key) return;
    let gone = false;
    void Promise.all(key.split('|').map((url) => artColor(smallUrl(url)))).then((found) => {
      if (!gone) setColors([...new Set(found.filter((it): it is string => !!it))]);
    });
    return () => { gone = true; };
  }, [open, key]);

  const current = lookOf(design);
  const own = design.color ?? colors[0];
  const ids = (Object.keys(LOOKS) as LookId[]).filter((id) => id !== 'obra' || own);

  const choose = (id: LookId) => {
    if (id !== 'obra') { onDesign({ ...LOOKS[id].design }); return; }
    // Touched again, the colour of the next work.
    const next = current === 'obra' ? colors[(colors.indexOf(design.color ?? '') + 1) % Math.max(colors.length, 1)] ?? own : own;
    onDesign({ ...LOOKS.obra.design, color: next });
  };

  return (
    <>
      <div className="pf-looks" role="group" aria-label={es ? 'Aspecto' : 'Look'}>
        {ids.map((id) => {
          const look = LOOKS[id];
          return (
            <button key={id} type="button" aria-pressed={current === id} onClick={() => choose(id)} className="pf-look"
              title={id === 'obra' ? (es ? 'Toca otra vez para el color de otra obra' : 'Touch again for the colour of another work') : undefined}>
              <span className="pf-look-page" data-style={look.design.style} data-tone={look.design.tone} data-accent="tinta" aria-hidden="true"
                style={id === 'obra' ? ({ '--pf-bg': own } as CSSProperties) : undefined}>
                <span className="pf-look-aa">Aa</span>
                {pictures.length > 0 && <img src={smallUrl(pictures[ids.indexOf(id) % pictures.length])} alt="" loading="lazy" draggable={false} />}
              </span>
              <span>{es ? look.es : look.en}</span>
            </button>
          );
        })}
      </div>
      {design.tone !== 'obra' && (
        <div className="pf-tints" role="radiogroup" aria-label={es ? 'Color de los detalles' : 'Colour of the details'}>
          {ACCENTS.map((accent) => (
            <button key={accent} type="button" role="radio" aria-checked={design.accent === accent} data-accent={accent} className="pf-tint ios-press"
              aria-label={es ? ACCENT_LABELS[accent].es : ACCENT_LABELS[accent].en} onClick={() => onDesign({ ...design, accent })}>
              <Check strokeWidth={3} />
            </button>
          ))}
        </div>
      )}
    </>
  );
}
