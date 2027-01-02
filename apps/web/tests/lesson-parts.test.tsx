import { fireEvent, render, screen } from "@testing-library/react";
import { useState, type ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";

import { ClearedPanel } from "@/components/cleared-panel";
import { Decision } from "@/components/decision";
import { QuestionOptions } from "@/components/question-options";
import { TestList, type ListedTest } from "@/components/test-list";

const options = [
  { id: "email", text: "WHERE email = 'a@example.com'", code: true },
  { id: "name", text: "WHERE name = 'Smith'", code: true },
  { id: "order", text: "ORDER BY email LIMIT 10", code: true },
];

function Question({
  onPick,
}: Readonly<{ onPick: (id: string) => void }>): ReactElement {
  const [picked, setPicked] = useState<string>();
  return (
    <>
      <h1 id="question">Which one does a full scan?</h1>
      <QuestionOptions
        labelledBy="question"
        options={options.map((option) =>
          option.id === picked ? { ...option, reason: `About ${option.id}` } : option,
        )}
        picked={picked}
        answer={picked === "name" ? "name" : undefined}
        onPick={(id) => {
          setPicked(id);
          onPick(id);
        }}
      />
    </>
  );
}

describe("QuestionOptions", () => {
  it("is one group that the question names, entered at one place", () => {
    render(<Question onPick={vi.fn()} />);

    expect(
      screen.getByRole("radiogroup", { name: "Which one does a full scan?" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("radio").map((radio) => radio.tabIndex)).toStrictEqual([
      0, -1, -1,
    ]);
  });

  it("opens the reason of a pick that is not the answer, and keeps the rest open", () => {
    const onPick = vi.fn();
    render(<Question onPick={onPick} />);

    fireEvent.click(screen.getByRole("radio", { name: /email =/ }));

    const miss = screen.getByRole("radio", { checked: true });
    expect(miss).toHaveAccessibleDescription("About email");
    fireEvent.click(screen.getByRole("radio", { name: /name =/ }));
    expect(screen.getByRole("radio", { checked: true })).toHaveAccessibleDescription(
      "About name",
    );
    expect(onPick.mock.calls).toStrictEqual([["email"], ["name"]]);
  });

  it("walks over the options with the arrow keys without answering", () => {
    const onPick = vi.fn();
    render(<Question onPick={onPick} />);
    const [first, second, third] = screen.getAllByRole("radio");

    first?.focus();
    fireEvent.keyDown(first ?? document, { key: "ArrowDown" });
    expect(second).toHaveFocus();
    fireEvent.keyDown(second ?? document, { key: "ArrowUp" });
    fireEvent.keyDown(first ?? document, { key: "ArrowLeft" });
    expect(third).toHaveFocus();
    fireEvent.keyDown(third ?? document, { key: "ArrowRight" });
    expect(first).toHaveFocus();
    fireEvent.keyDown(first ?? document, { key: "a" });
    expect(first).toHaveFocus();
    expect(onPick).not.toHaveBeenCalled();
  });
});

describe("Decision", () => {
  const designs = [
    { id: "btree", code: "(item)", kind: "B-tree" },
    { id: "trigram", code: "(item)", kind: "GIN (pg_trgm)" },
  ];

  it("picks with a click and with the arrow keys", () => {
    const onPick = vi.fn();
    render(
      <Decision
        id="item-search"
        title="Index for the item search"
        options={designs}
        picked="btree"
        locked={false}
        onPick={onPick}
      />,
    );

    const picked = screen.getByRole("radio", { checked: true });
    expect(picked).toHaveTextContent("B-tree");
    picked.focus();
    fireEvent.keyDown(picked, { key: "ArrowRight" });
    expect(screen.getByRole("radio", { checked: false })).toHaveFocus();
    expect(onPick).toHaveBeenCalledExactlyOnceWith("trigram");
  });

  it("takes no pick while the tests run", () => {
    render(
      <Decision
        id="item-search"
        title="Index for the item search"
        options={designs}
        picked={undefined}
        locked
        onPick={vi.fn()}
      />,
    );

    for (const radio of screen.getAllByRole("radio")) expect(radio).toBeDisabled();
  });
});

describe("TestList", () => {
  const tests: ListedTest[] = [
    { id: "few", name: "A member with few orders", outcome: "passed", word: "Fast" },
    {
      id: "many",
      name: "A member with many orders",
      outcome: "failed",
      word: "Slow",
      reason: "It reads all of that member's orders.",
    },
    { id: "part", name: "Part of an item code", outcome: "waiting", word: "Running" },
  ];

  it("says each outcome in words, and the reason only under the test it belongs to", () => {
    render(
      <TestList
        title="Tests"
        count="1 / 3 passing"
        announcement=""
        tests={tests}
        landing
      />,
    );

    const rows = screen.getAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toStrictEqual([
      "A member with few ordersFast",
      "A member with many ordersSlowIt reads all of that member's orders.",
      "Part of an item codeRunning",
    ]);
  });

  it("announces a run as one count, in a region that was there before it", () => {
    const list = (announcement: string): ReactElement => (
      <TestList
        title="Tests"
        count="1 / 3 passing"
        announcement={announcement}
        tests={tests}
        landing={false}
      />
    );
    const { rerender } = render(list(""));
    const status = screen.getByRole("status");
    expect(status).toBeEmptyDOMElement();

    rerender(list("1 / 3 passing"));
    expect(screen.getByRole("status")).toBe(status);
    expect(status).toHaveTextContent("1 / 3 passing");
  });
});

describe("ClearedPanel", () => {
  it("explains the design, and keeps the other options' reasons closed at first", () => {
    render(
      <ClearedPanel
        title="Cleared"
        run="Passed on run 3"
        explanation={["Choose an index by the conditions."]}
        reasonsLabel="Why not the other options"
        reasons={[
          { id: "user", code: "(user_id)", kind: "B-tree", texts: ["It sorts them."] },
        ]}
      >
        <a href="/en/">Next theme</a>
      </ClearedPanel>,
    );

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Cleared");
    expect(screen.getByText("Choose an index by the conditions.")).toBeVisible();
    expect(screen.getByText("It sorts them.")).not.toBeVisible();
    expect(screen.getByRole("link", { name: "Next theme" })).toBeVisible();
  });
});
