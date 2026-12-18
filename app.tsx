import { HexColorPicker } from "react-colorful";
import { useState, useEffect, useRef, Fragment, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  fresh,
  count,
  positive,
  generate,
  review,
  type Field,
  type Project,
  type Color,
} from "./calculator.ts";
import yarn from "./yarn.svg";
type Stats = NonNullable<ReturnType<typeof review>>;
const fmt = (x: number) => +x.toFixed(2) || (x ? +x.toPrecision(2) : 0);
const size = (m: Stats) =>
  fmt(m.w + 2 * m.b) + " × " + fmt(m.h + 2 * m.b) + " cm";
const key = "blanket.v1";
const gauge: Field[] = ["w", "h", "st", "rows", "g"];
const fallback = { w: 10, h: 10, st: 10, rows: 10, g: 5 };
const required: Field[] = ["a", "b", "margin", "w", "h", "st", "rows", "g"];
const whole = (k: string) => ["rows", "st"].includes(k) || /^r\d+$/.test(k);
const valid = (k: string, v: number) =>
  k === "margin"
    ? Number.isFinite(v) && v >= 0 && v < 100
    : whole(k)
      ? count(v)
      : positive(v);
const isHex = (v: string) => /^#[a-f0-9]{6}$/i.test(v);
function restore(): Project | null {
  try {
    const s: Project = JSON.parse(localStorage.getItem(key) || "null");
    if (
      !s ||
      !Array.isArray(s.colors) ||
      s.colors.length !== 2 ||
      !s.colors.every(
        (c) => typeof c.name === "string" && c.name.trim() && isHex(c.hex),
      ) ||
      !required.every((k) => Number.isFinite(s[k]) && valid(k, s[k])) ||
      ![0, 1].includes(s.side) ||
      typeof s.border !== "boolean" ||
      !["width", "ratio"].includes(s.mode) ||
      !Array.isArray(s.stripes) ||
      !s.stripes.every(
        (t) => [0, 1].includes(t.c) && (t.r === null || Number.isFinite(t.r)),
      )
    )
      return null;
    for (const k of ["width", "x", "y", "depth"] as const)
      if (!Number.isFinite(s[k])) s[k] = NaN;
    s.name =
      typeof s.name === "string" && s.name.trim() ? s.name : "Untitled project";
    s.margin = 10;
    s.estimated = !!s.estimated;
    if (!positive(s.x) || !positive(s.y)) {
      s.x = 3;
      s.y = 4;
    }
    return s;
  } catch {
    return null;
  }
}
function Modal({
  children,
  close,
}: {
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={close}>
      {children}
    </dialog>
  );
}
function Picker({
  color,
  done,
  close,
}: {
  color: Color;
  done: (c: Color) => void;
  close: () => void;
}) {
  const [custom, setCustom] = useState(false);
  const [hex, setHex] = useState(color.hex);
  const channels = (v: string) =>
    [1, 3, 5].map((i) => String(parseInt(v.slice(i, i + 2), 16)));
  const [rgb, setRgb] = useState(channels(hex));
  const presets = {
    Rose: "#C85864",
    Apricot: "#E88E58",
    Honey: "#E8BF56",
    Sage: "#82A172",
    Teal: "#176B70",
    Denim: "#50759C",
    Iris: "#766099",
    Blush: "#EDC5CC",
    Beige: "#C7B49C",
    Cream: "#F7F2E8",
    Black: "#231C1F",
  };
  function apply(value: string, label: string) {
    const auto =
      !color.name.trim() ||
      (!color.customName &&
        (Object.keys(presets).includes(color.name) || isHex(color.name)));
    done({ hex: value, name: auto ? label : color.name, customName: !auto });
  }
  if (!custom)
    return (
      <Modal close={close}>
        <h2>Choose colour</h2>
        <div className="palette">
          {Object.entries(presets).map(([label, value]) => (
            <button
              key={label}
              title={label}
              aria-label={label}
              aria-pressed={value.toLowerCase() === color.hex.toLowerCase()}
              style={{ background: value }}
              onClick={() => apply(value, label)}
            />
          ))}
        </div>
        <hr />
        <button className="addColor" onClick={() => setCustom(true)}>
          ＋ Custom colour
        </button>
        <div className="actions">
          <button onClick={close}>Cancel</button>
        </div>
      </Modal>
    );
  function sync(v: string) {
    setHex(v);
    if (isHex(v)) setRgb(channels(v));
  }
  return (
    <Modal close={close}>
      <h2>Choose colour</h2>
      <HexColorPicker color={isHex(hex) ? hex : color.hex} onChange={sync} />
      <div className="colourTools">
        <i style={{ background: isHex(hex) ? hex : color.hex }} />
        {"EyeDropper" in window && (
          <button
            onClick={async () => {
              const Dropper = (
                window as unknown as {
                  EyeDropper: new () => {
                    open: () => Promise<{ sRGBHex: string }>;
                  };
                }
              ).EyeDropper;
              try {
                sync((await new Dropper().open()).sRGBHex);
              } catch {
                /* Selection cancelled */
              }
            }}
          >
            Pick from screen
          </button>
        )}
      </div>
      <div className="channels">
        {" "}
        <label>
          HEX
          <input id="hex" value={hex} onChange={(e) => sync(e.target.value)} />
        </label>
        <div className="rgb">
          {rgb.map((v, i) => (
            <label key={i}>
              {"RGB"[i]}
              <input
                type="number"
                min="0"
                max="255"
                value={v}
                onChange={(e) => {
                  const arr = [...rgb];
                  arr[i] = e.target.value;
                  setRgb(arr);
                  setHex(
                    arr.every(
                      (x) =>
                        x !== "" &&
                        Number.isInteger(+x) &&
                        +x >= 0 &&
                        +x <= 255,
                    )
                      ? "#" +
                          arr
                            .map((x) => (+x).toString(16).padStart(2, "0"))
                            .join("")
                      : "",
                  );
                }}
              />
            </label>
          ))}
        </div>
      </div>
      <small>{!isHex(hex) && "Use #RRGGBB or RGB values from 0 to 255."}</small>{" "}
      <div className="actions">
        <button data-act="close" onClick={close}>
          Cancel
        </button>
        <button
          className="primary"
          data-act="done"
          disabled={!isHex(hex)}
          onClick={() => apply(hex, hex)}
        >
          OK
        </button>
      </div>
    </Modal>
  );
}
function Numeric({
  id,
  title,
  value,
  unit,
  change,
  attempt = false,
}: {
  id: string;
  title: string;
  value: number;
  unit?: string;
  change: (v: number) => void;
  attempt?: boolean;
}) {
  const [blur, setBlur] = useState(false);
  const error =
    (attempt ||
      (blur && !(gauge.includes(id as Field) && Number.isNaN(value)))) &&
    !valid(id, value);
  return (
    <label>
      {title}
      <span className="input">
        <input
          type="number"
          step={whole(id) ? 1 : "any"}
          data-key={id}
          value={Number.isFinite(value) ? value : ""}
          onChange={(e) => change(e.target.valueAsNumber)}
          onBlur={() => setBlur(true)}
          aria-invalid={error}
        />
        {unit}
      </span>
      {error && (
        <small>
          {id === "margin"
            ? "Enter 0 to less than 100%."
            : whole(id)
              ? "Enter a positive whole number."
              : "Enter a value greater than zero."}
        </small>
      )}
    </label>
  );
}
function Home({
  saved,
  start,
  resume,
}: {
  saved: Project | null;
  start: () => void;
  resume: () => void;
}) {
  const m = saved && review(saved);
  return (
    <>
      {saved && (
        <section className="saved">
          <div>
            <b>Your saved project</b>
            <h2>{saved.name}</h2>Striped rectangle ·{" "}
            {m ? size(m) : "Unfinished project"}
          </div>
          <button className="primary" data-act="resume" onClick={resume}>
            Resume project →
          </button>
        </section>
      )}
      <section className="hero">
        <div>
          <h1>
            Make something with the <em>yarn you have.</em>
          </h1>
          <p>
            Design a crochet blanket, see how much yarn it needs, and get a
            personalised pattern.
          </p>
        </div>
        <img src={yarn} alt="" />
      </section>
      <h2>Choose your blanket style</h2>
      <div className="cards">
        <button className="card" data-act="start" onClick={start}>
          <span className="sample" />
          <span>
            <strong>Striped rectangle</strong>
            <span>Two colours, custom stripes and an optional border.</span>
            <b>Start a project →</b>
          </span>
        </button>
        <div className="card future">
          <span className="gridIcon">▦</span>
          <span>
            <strong>More blanket styles</strong>Not available yet.
          </span>
        </div>
      </div>
    </>
  );
}
function Summary({ p, m }: { p: Project; m: Stats | null }) {
  let y = m?.b ?? 0;
  return (
    <div id="summary">
      {m ? (
        <>
          <div className="preview">
            <svg
              role="img"
              aria-label="Striped blanket preview"
              viewBox={`0 0 ${m.w + 2 * m.b} ${m.h + 2 * m.b}`}
            >
              <rect width="100%" height="100%" fill={p.colors[p.side].hex} />
              {p.stripes.map((s, i) => {
                const h = (s.r * m.h) / m.rows,
                  top = y;
                y += h;
                return (
                  <rect
                    key={i}
                    x={m.b}
                    y={top}
                    width={m.w}
                    height={h}
                    fill={p.colors[s.c].hex}
                  />
                );
              })}
            </svg>
          </div>
          <h2>{size(m)}</h2>Finished size · {m.n} stitches × {m.rows} rows
          <p>
            Body {fmt(m.w)} × {fmt(m.h)} cm
          </p>
          {m.used.map((v, i) => (
            <div className="budget" key={i}>
              <i style={{ background: p.colors[i].hex }} />{" "}
              <b>
                {i ? "B" : "A"} · {p.colors[i].name}
              </b>{" "}
              · {fmt(v)} / {fmt(m.budgets[i])} g
              <div className="track">
                <div
                  style={{
                    width: Math.min(100, (v / m.budgets[i]) * 100) + "%",
                    background: p.colors[i].hex,
                  }}
                />
              </div>
              {m.left[i] < -1e-10 * m.cost ? (
                <strong className="error">Short by {fmt(-m.left[i])} g</strong>
              ) : (
                fmt(Math.max(0, m.left[i])) + " g left"
              )}
            </div>
          ))}
          <b role="status" className={m.ok ? "good" : "error"}>
            {m.ok
              ? "✓ Within yarn budget"
              : (!m.both ? "Include both colours. " : "") +
                (m.left.some((x) => x < -1e-10 * m.cost)
                  ? "Reduce rows, width or border to fit your yarn. "
                  : "") +
                "Export unavailable."}
          </b>
        </>
      ) : (
        <b className="error">
          Check the width, border and whole row counts. Add stripes in both
          colours before exporting.
        </b>
      )}
    </div>
  );
}
function Pattern({ p, back }: { p: Project; back: () => void }) {
  const m = review(p),
    text = m ? instructions(p, m) : "";
  const [status, setStatus] = useState("");
  async function copy() {
    if (!m?.ok) return;
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Copied!");
    } catch {
      setStatus(
        "Clipboard unavailable. Select the instructions or download the file.",
      );
    }
  }
  function download() {
    if (!m?.ok) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([text], { type: "text/plain;charset=utf-8" }),
    );
    link.download = p.name.replace(/[^a-z0-9 _-]/gi, "_") + ".txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  }
  return (
    <>
      <h1>{p.name} · Project pattern</h1>
      <div className="layout">
        <Summary p={p} m={m} />
        <div>
          <h2>Instructions</h2>
          <article>{text}</article>
        </div>
      </div>
      <div className="actions">
        <button data-act="back" onClick={back}>
          ← Designer
        </button>
        <button disabled={!m?.ok} data-act="copy" onClick={copy}>
          Copy instructions
        </button>
        <button
          disabled={!m?.ok}
          data-act="download"
          onClick={download}
          className="primary"
        >
          Download .txt
        </button>
      </div>
      <p role="status">{status}</p>
    </>
  );
}

type Page = "home" | "setup" | "designer" | "pattern";
function App() {
  const [saved, setSaved] = useState(restore);
  const [p, setProject] = useState(fresh);
  const [page, go] = useState<Page>("home");
  const [warning, warn] = useState(false);
  const [attempt, attempted] = useState(false);
  const [error, fail] = useState(false);
  const [pick, setPick] = useState<number | null>(null);
  const [replace, confirm] = useState(false);
  const [editing, edit] = useState(false);
  useEffect(() => {
    window.scrollTo(0, 0);
    const h = document.querySelector("h1")!;
    h.tabIndex = -1;
    h.focus({ preventScroll: true });
    attempted(false);
    fail(false);
  }, [page]);
  function save(next: Project) {
    setProject(next);
    setSaved(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      warn(false);
    } catch {
      warn(true);
    }
  }
  function change(patch: Partial<Project>) {
    fail(false);
    const next = { ...p, ...patch };
    if (page === "designer" && "width" in patch) next.mode = "width";
    if (page === "designer") save(next);
    else setProject(next);
  }
  function start() {
    confirm(false);
    edit(false);
    setProject(fresh());
    go("setup");
  }
  function resume() {
    setProject(saved!);
    go("designer");
  }
  function submit(keep = false) {
    const setup = page === "setup";
    const estimated = setup
      ? gauge.every((k) => Number.isNaN(p[k]))
      : p.estimated;
    const project = {
      ...p,
      ...(estimated ? fallback : {}),
      estimated,
      name: p.name.trim(),
      colors: p.colors.map((c) => ({ ...c, name: c.name.trim() })),
    };
    const keys: Field[] = setup
      ? ["a", "b", ...(estimated ? [] : gauge)]
      : p.mode === "ratio"
        ? ["x", "y"]
        : ["width"];
    if (p.border) keys.push("depth");
    attempted(true);
    if (setup && (!project.name || project.colors.some((c) => !c.name))) {
      document
        .querySelector<HTMLInputElement>(
          !project.name
            ? "#projectName"
            : "#color" + project.colors.findIndex((c) => !c.name),
        )
        ?.focus();
      return;
    }
    const bad = keys.find((k) => !valid(k, p[k]));
    if (bad) {
      document
        .querySelector<HTMLInputElement>("[data-key=" + bad + "]")
        ?.focus();
      return;
    }
    const next = keep
      ? project
      : generate(
          project,
          p.mode === "ratio",
          setup ? 0 : 1 - (p.stripes[0]?.c ?? 1),
        );
    if (!next) {
      fail(true);
      return;
    }
    if (keep) next.stripes = p.stripes;
    save(next);
    fail(false);
    go("designer");
  }
  const field = (id: Field, title: string, unit?: string) => (
    <Numeric
      key={id}
      {...{
        id,
        title,
        unit,
        attempt:
          attempt &&
          !(
            gauge.includes(id as Field) &&
            gauge.every((k) => Number.isNaN(p[k]))
          ),
      }}
      value={p[id]}
      change={(v) => change({ [id]: v })}
    />
  );
  const options = p.colors.map((c, i) => (
    <option key={i} value={i}>
      {i ? "B" : "A"} · {c.name}
    </option>
  ));
  const border = (
    <>
      <h2>Border</h2>
      <label className="check">
        <input
          type="checkbox"
          id="border"
          checked={p.border}
          onChange={(e) => change({ border: e.target.checked })}
        />{" "}
        Add a simple border
      </label>
      {p.border && (
        <div className="fields">
          <label>
            Border colour
            <select
              value={p.side}
              onChange={(e) => change({ side: +e.target.value })}
            >
              {options}
            </select>
          </label>
          {field("depth", "Border width", "cm")}
        </div>
      )}
      <p>Border estimates assume the same yarn per cm² as your swatch.</p>
    </>
  );
  const notice = error && (
    <div role="alert">
      No feasible two-colour blanket. Try a thinner border or more yarn. Each
      colour needs at least one whole row.
    </div>
  );
  const list = p.stripes;
  function stripe(i: number, c: number, r: number) {
    change({ stripes: list.map((s, j) => (i === j ? { c, r } : s)) });
  }
  function move(i: number, j: number) {
    const stripes = [...list];
    [stripes[i], stripes[j]] = [stripes[j], stripes[i]];
    change({ stripes });
  }
  return (
    <>
      <header>
        <nav>
          <button className="logo" onClick={() => go("home")}>
            <span>cc</span>crochet calculator.
          </button>
          <button className="link" onClick={() => go("home")}>
            Home
          </button>
        </nav>
      </header>
      <main>
        {warning && (
          <p className="error">
            Browser storage unavailable. Changes may be lost on reload. Download
            your pattern while it is open.
          </p>
        )}
        {page === "home" && (
          <Home
            saved={saved}
            start={() => (saved ? confirm(true) : start())}
            resume={resume}
          />
        )}
        {replace && (
          <Modal close={() => confirm(false)}>
            <h2>Start a new project?</h2>
            <p>
              Your saved project will be replaced when you generate the new
              pattern. Export it first to keep a copy.
            </p>
            <div className="actions">
              <button data-act="close" onClick={() => confirm(false)}>
                Cancel
              </button>
              <button className="primary" onClick={start}>
                Replace project
              </button>
            </div>
          </Modal>
        )}
        {pick !== null && (
          <Picker
            color={p.colors[pick]}
            close={() => setPick(null)}
            done={(color) => {
              change({
                colors: p.colors.map((c, i) => (i === pick ? color : c)),
              });
              setPick(null);
            }}
          />
        )}
        {page === "setup" && (
          <>
            <h1>Project</h1>
            <p>Striped rectangle · Two colours</p>
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <section>
                <label>
                  Project name
                  <input
                    required
                    id="projectName"
                    maxLength={80}
                    value={p.name}
                    aria-invalid={attempt && !p.name.trim()}
                    onChange={(e) => change({ name: e.target.value })}
                  />
                  {attempt && !p.name.trim() && (
                    <small>Enter a project name.</small>
                  )}
                </label>
                <h2>Your yarn</h2>
                <div className="fields">
                  {p.colors.map(({ name, hex }, i) => (
                    <Fragment key={i}>
                      <div>
                        <label htmlFor={"color" + i}>
                          Colour {i ? "B" : "A"}
                        </label>
                        <div className="yarnName">
                          <button
                            type="button"
                            aria-label={"Choose colour " + (i ? "B" : "A")}
                            data-act={"pick" + i}
                            onClick={() => setPick(i)}
                          >
                            <i style={{ background: hex }} />
                          </button>
                          <input
                            id={"color" + i}
                            maxLength={40}
                            value={name}
                            aria-invalid={attempt && !name.trim()}
                            onChange={(e) =>
                              change({
                                colors: p.colors.map((c, j) =>
                                  i === j
                                    ? {
                                        ...c,
                                        customName: true,
                                        name: e.target.value,
                                      }
                                    : c,
                                ),
                              })
                            }
                          />
                        </div>
                        {attempt && !name.trim() && (
                          <small>Enter a colour name.</small>
                        )}
                      </div>
                      {field(i ? "b" : "a", "Weight available", "g")}
                    </Fragment>
                  ))}
                </div>
              </section>
              <section>
                <h2>Your gauge swatch (optional)</h2>
                <p>
                  Leave all five fields blank for an estimate based on a 10 × 10
                  cm swatch with 10 stitches, 10 rows and 5 g of yarn. For a
                  closer estimate, measure and weigh your own swatch.
                </p>
                <div className="fields">
                  {field("w", "Width", "cm")}
                  {field("h", "Height", "cm")}
                  {field("st", "Stitches")}
                  {field("rows", "Rows")}
                  {field("g", "Swatch weight", "g")}
                </div>
              </section>
              <section>{border}</section>
              {notice}
              <div className="actions">
                {editing && (
                  <>
                    <button type="button" onClick={resume}>
                      Cancel
                    </button>
                    <button type="button" onClick={() => submit(true)}>
                      Keep stripes
                    </button>
                  </>
                )}
                <button className="primary">Generate pattern →</button>
              </div>
            </form>
          </>
        )}
        {page === "designer" && (
          <>
            <h1>{p.name}</h1>
            <p>
              We reserve 10% of each yarn as a safety margin.
              {p.estimated && " Measurements use the estimated gauge."}
            </p>
            <div className="layout">
              <Summary p={p} m={review(p)} />
              <div>
                <label>
                  Project sizing
                  <select
                    value={p.mode}
                    onChange={(e) =>
                      change({
                        mode: e.target.value === "width" ? "width" : "ratio",
                      })
                    }
                  >
                    <option value="ratio">Width to height ratio</option>
                    <option value="width">Body width</option>
                  </select>
                </label>
                {p.mode === "ratio" ? (
                  <>
                    <div className="fields">
                      {field("x", "Width ratio")}
                      {field("y", "Height ratio")}
                    </div>
                    <p>
                      Regenerate to apply the ratio and replace your stripes.
                    </p>
                  </>
                ) : (
                  field("width", "Body width before border", "cm")
                )}
                <h2>Stripes</h2>
                {list.map(({ c, r }, i) => (
                  <div className="stripe" key={i}>
                    <label>
                      Colour {i + 1}
                      <select
                        value={c}
                        onChange={(e) => stripe(i, +e.target.value, r)}
                      >
                        {options}
                      </select>
                    </label>
                    <Numeric
                      id={"r" + i}
                      title="Rows"
                      value={r}
                      change={(v) => stripe(i, c, v)}
                    />
                    <div>
                      <button
                        className="icon"
                        data-act={"up" + i}
                        aria-label={"Move up stripe " + (i + 1)}
                        disabled={!i}
                        onClick={() => move(i, i - 1)}
                      >
                        ↑
                      </button>
                      <button
                        className="icon"
                        aria-label={"Move down stripe " + (i + 1)}
                        disabled={i === list.length - 1}
                        onClick={() => move(i, i + 1)}
                      >
                        ↓
                      </button>
                      <button
                        className="icon"
                        data-act={"remove" + i}
                        aria-label={"Remove stripe " + (i + 1)}
                        onClick={() =>
                          change({ stripes: list.filter((_, j) => i !== j) })
                        }
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))}
                <button
                  data-act="add"
                  onClick={() =>
                    change({
                      stripes: [
                        ...list,
                        { c: 1 - (list.at(-1)?.c ?? 1), r: 1 },
                      ],
                    })
                  }
                >
                  + Add stripe
                </button>
                {border}
              </div>
            </div>
            {notice}
            <div className="actions">
              <button
                onClick={() => {
                  edit(true);
                  if (p.estimated)
                    setProject({
                      ...p,
                      w: NaN,
                      h: NaN,
                      st: NaN,
                      rows: NaN,
                      g: NaN,
                    });
                  go("setup");
                }}
              >
                Edit project
              </button>
              <button data-act="regen" onClick={() => submit()}>
                Regenerate
              </button>
              <button
                className="primary"
                data-act="review"
                onClick={() => go("pattern")}
              >
                Review pattern →
              </button>
            </div>
          </>
        )}
        {page === "pattern" && <Pattern p={p} back={() => go("designer")} />}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
function instructions(p: Project, m: Stats) {
  let row = 1;
  const yarn = (i: number) => (i ? "B" : "A") + " · " + p.colors[i].name;
  return [
    p.name,
    `Striped rectangle · ${size(m)} finished`,
    `Work ${m.n} stitches per row using the stitch and hook from your swatch. Work ${m.rows} rows in total.`,
    "",
    ...p.stripes.map((s) => {
      const from = row;
      row += +s.r;
      return `Rows ${from}–${row - 1} · ${yarn(s.c)} (${s.r} rows)`;
    }),
    "",
    p.border
      ? `Work evenly around all four edges in ${yarn(p.side)} until the border measures ${m.b} cm. Increase at corners to keep it flat.`
      : "No border.",
    "Fasten off and weave in ends.",
    "",
    `Estimated yarn · ${fmt(m.used[0] + m.used[1])} g total · ${+p.margin}% safety margin`,
    ...m.used.map(
      (v, i) => `${yarn(i)} · ${fmt(v)} g of ${fmt(m.budgets[i])} g usable`,
    ),
  ].join("\n");
}
