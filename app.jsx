const { useEffect, useMemo, useState } = React;

const STORAGE_KEY = "teamgoals.plan.v1";
const GOAL_CATEGORIES = [
  "Business & Career",
  "Financial",
  "Health & Fitness",
  "Relationship",
  "Personal Growth",
  "Other",
];
const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const buildYearPlan = () => {
  const startYear = new Date().getFullYear();
  return Array.from({ length: 5 }, (_, index) => {
    const year = startYear + index;
    return {
      id: crypto.randomUUID(),
      label: year,
      newThing: "",
      upgradeOne: "",
      upgradeTwo: "",
    };
  });
};

const createStandard = () => ({
  id: crypto.randomUUID(),
  frequency: "Daily",
  description: "",
  target: "",
  unit: "",
});

const buildGoalAreas = () => [
  { id: crypto.randomUUID(), name: "Primary Goal 1", standards: [createStandard()] },
  { id: crypto.randomUUID(), name: "Primary Goal 2", standards: [createStandard()] },
  { id: crypto.randomUUID(), name: "Primary Goal 3", standards: [createStandard()] },
  { id: crypto.randomUUID(), name: "", standards: [createStandard()] },
  { id: crypto.randomUUID(), name: "", standards: [createStandard()] },
  { id: crypto.randomUUID(), name: "", standards: [createStandard()] },
];

const buildInitialPlan = () => ({
  categories: [],
  otherCategory: "",
  vision: "",
  why: "",
  yearlyPlan: buildYearPlan(),
  quarterly: {
    q1: "",
    q2: "",
    q3: "",
    q4: "",
  },
  goalAreas: buildGoalAreas(),
  weeklyCompletions: {},
});

const getWeekStart = (date) => {
  const base = new Date(date);
  const day = base.getDay();
  const mondayOffset = (day + 6) % 7;
  base.setDate(base.getDate() - mondayOffset);
  base.setHours(0, 0, 0, 0);
  return base;
};

const toDateKey = (date) => date.toISOString().split("T")[0];

const buildWeekDays = (weekStart) =>
  Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + index);
    return date;
  });

const loadPlan = () => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return buildInitialPlan();
  try {
    const parsed = JSON.parse(stored);
    return {
      ...buildInitialPlan(),
      ...parsed,
      yearlyPlan: parsed.yearlyPlan?.length === 5 ? parsed.yearlyPlan : buildYearPlan(),
      goalAreas: parsed.goalAreas?.length ? parsed.goalAreas : buildGoalAreas(),
    };
  } catch (error) {
    return buildInitialPlan();
  }
};

const savePlan = (plan) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(plan));
};

const InlineHint = ({ show, children }) =>
  show ? <p className="hint">{children}</p> : null;

function App() {
  const [plan, setPlan] = useState(buildInitialPlan);
  const [weekStart, setWeekStart] = useState(getWeekStart(new Date()));

  useEffect(() => {
    setPlan(loadPlan());
  }, []);

  useEffect(() => {
    savePlan(plan);
  }, [plan]);

  const weekDays = useMemo(() => buildWeekDays(weekStart), [weekStart]);

  const updatePlan = (changes) => setPlan((prev) => ({ ...prev, ...changes }));

  const toggleCategory = (category) => {
    setPlan((prev) => {
      const exists = prev.categories.includes(category);
      const categories = exists
        ? prev.categories.filter((item) => item !== category)
        : [...prev.categories, category];
      return { ...prev, categories };
    });
  };

  const updateYearField = (yearId, field, value) => {
    setPlan((prev) => ({
      ...prev,
      yearlyPlan: prev.yearlyPlan.map((year) =>
        year.id === yearId ? { ...year, [field]: value } : year,
      ),
    }));
  };

  const updateQuarter = (quarter, value) => {
    setPlan((prev) => ({
      ...prev,
      quarterly: { ...prev.quarterly, [quarter]: value },
    }));
  };

  const updateGoalArea = (goalId, value) => {
    setPlan((prev) => ({
      ...prev,
      goalAreas: prev.goalAreas.map((area) =>
        area.id === goalId ? { ...area, name: value } : area,
      ),
    }));
  };

  const addGoalArea = () => {
    setPlan((prev) => ({
      ...prev,
      goalAreas: [...prev.goalAreas, { id: crypto.randomUUID(), name: "", standards: [createStandard()] }],
    }));
  };

  const addStandard = (goalId) => {
    setPlan((prev) => ({
      ...prev,
      goalAreas: prev.goalAreas.map((area) =>
        area.id === goalId
          ? { ...area, standards: [...area.standards, createStandard()] }
          : area,
      ),
    }));
  };

  const updateStandard = (goalId, standardId, field, value) => {
    setPlan((prev) => ({
      ...prev,
      goalAreas: prev.goalAreas.map((area) => {
        if (area.id !== goalId) return area;
        return {
          ...area,
          standards: area.standards.map((standard) =>
            standard.id === standardId
              ? { ...standard, [field]: value }
              : standard,
          ),
        };
      }),
    }));
  };

  const allStandards = useMemo(
    () =>
      plan.goalAreas.flatMap((area) =>
        area.standards.map((standard) => ({
          ...standard,
          goalName: area.name || "Other goal",
        })),
      ),
    [plan.goalAreas],
  );

  const toggleCompletion = (standardId, dateKey) => {
    setPlan((prev) => {
      const existing = prev.weeklyCompletions[standardId] || {};
      const completed = !existing[dateKey];
      return {
        ...prev,
        weeklyCompletions: {
          ...prev.weeklyCompletions,
          [standardId]: {
            ...existing,
            [dateKey]: completed,
          },
        },
      };
    });
  };

  const handleWeekChange = (event) => {
    const selected = event.target.value;
    if (!selected) return;
    setWeekStart(getWeekStart(new Date(selected)));
  };

  const visionEmpty = plan.vision.trim().length === 0;
  const whyEmpty = plan.why.trim().length === 0;

  return (
    <div className="app">
      <header className="hero">
        <div>
          <p className="eyebrow">5-Year Goal Planning</p>
          <h1>Design the future you want to live.</h1>
          <p className="subhead">
            Capture your five-year vision, map out yearly upgrades, set standards,
            and track weekly progress.
          </p>
        </div>
      </header>

      <section className="panel">
        <h2>Section 1 — 5-Year Vision</h2>
        <p className="instruction">
          Give yourself permission to dream. Write not just WHAT you want, but
          WHY you want it. Your “why” is the fuel for your transformation.
        </p>
        <div className="field-group">
          <label>Goal Categories</label>
          <div className="pill-grid">
            {GOAL_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                className={
                  plan.categories.includes(category) ? "pill active" : "pill"
                }
                onClick={() => toggleCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>
          {plan.categories.includes("Other") ? (
            <input
              type="text"
              placeholder="Label your other category"
              value={plan.otherCategory}
              onChange={(event) =>
                updatePlan({ otherCategory: event.target.value })
              }
            />
          ) : null}
        </div>
        <div className="field-grid">
          <div>
            <label htmlFor="vision">5-year vision: What do you want?</label>
            <textarea
              id="vision"
              rows={4}
              value={plan.vision}
              onChange={(event) => updatePlan({ vision: event.target.value })}
              placeholder="Describe the outcomes, lifestyle, or impact you want."
            />
            <InlineHint show={visionEmpty}>
              Add at least a sentence so you can anchor the rest of the plan.
            </InlineHint>
          </div>
          <div>
            <label htmlFor="why">5-year why: Why do you want it?</label>
            <textarea
              id="why"
              rows={4}
              value={plan.why}
              onChange={(event) => updatePlan({ why: event.target.value })}
              placeholder="Capture the deeper motivation behind your vision."
            />
            <InlineHint show={whyEmpty}>
              A strong “why” helps you stay consistent when things get hard.
            </InlineHint>
          </div>
        </div>
      </section>

      <section className="panel">
        <h2>Section 2 — 1-Year Breakdown (Year 1 through Year 5)</h2>
        <p className="instruction">
          One NEW big thing + Two UPGRADES per year. Sequencing = Success. Each
          year builds on the previous.
        </p>
        <div className="year-grid">
          {plan.yearlyPlan.map((year) => (
            <div key={year.id} className="year-card">
              <h3>{year.label}</h3>
              <label>One NEW big thing</label>
              <input
                type="text"
                value={year.newThing}
                onChange={(event) =>
                  updateYearField(year.id, "newThing", event.target.value)
                }
                placeholder="Example: Launch the signature product line"
              />
              <label>Upgrade 1</label>
              <input
                type="text"
                value={year.upgradeOne}
                onChange={(event) =>
                  updateYearField(year.id, "upgradeOne", event.target.value)
                }
                placeholder="Example: Build a repeatable sales pipeline"
              />
              <label>Upgrade 2</label>
              <input
                type="text"
                value={year.upgradeTwo}
                onChange={(event) =>
                  updateYearField(year.id, "upgradeTwo", event.target.value)
                }
                placeholder="Example: Hire a creative operations lead"
              />
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2>Section 3 — Year 1 Quarterly Milestones</h2>
        <p className="instruction">
          Break Year 1 into quarterly milestones. Where do you need to be by end
          of each quarter?
        </p>
        <div className="field-grid">
          {[
            { key: "q1", label: "Q1 milestone" },
            { key: "q2", label: "Q2 milestone" },
            { key: "q3", label: "Q3 milestone" },
            { key: "q4", label: "Q4 milestone" },
          ].map((quarter) => (
            <div key={quarter.key}>
              <label htmlFor={quarter.key}>{quarter.label}</label>
              <textarea
                id={quarter.key}
                rows={3}
                value={plan.quarterly[quarter.key]}
                onChange={(event) =>
                  updateQuarter(quarter.key, event.target.value)
                }
                placeholder="Describe what completion looks like."
              />
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2>Section 4 — Monthly Standards</h2>
        <p className="instruction">
          Standards are the daily/weekly/monthly actions that make your goals
          inevitable. Be specific and measurable.
        </p>
        <div className="goal-area-list">
          {plan.goalAreas.map((area) => (
            <div key={area.id} className="goal-area">
              <label>Goal area</label>
              <input
                type="text"
                value={area.name}
                onChange={(event) => updateGoalArea(area.id, event.target.value)}
                placeholder="Example: Revenue growth"
              />
              <div className="standards">
                {area.standards.map((standard, index) => (
                  <div key={standard.id} className="standard-row">
                    <div className="standard-header">
                      <span>Standard {index + 1}</span>
                    </div>
                    <select
                      value={standard.frequency}
                      onChange={(event) =>
                        updateStandard(
                          area.id,
                          standard.id,
                          "frequency",
                          event.target.value,
                        )
                      }
                    >
                      <option value="Daily">Daily</option>
                      <option value="Weekly">Weekly</option>
                      <option value="Monthly">Monthly</option>
                    </select>
                    <input
                      type="text"
                      value={standard.description}
                      onChange={(event) =>
                        updateStandard(
                          area.id,
                          standard.id,
                          "description",
                          event.target.value,
                        )
                      }
                      placeholder="Standard description"
                    />
                    <div className="target-row">
                      <input
                        type="number"
                        min="0"
                        value={standard.target}
                        onChange={(event) =>
                          updateStandard(
                            area.id,
                            standard.id,
                            "target",
                            event.target.value,
                          )
                        }
                        placeholder="Target #"
                      />
                      <input
                        type="text"
                        value={standard.unit}
                        onChange={(event) =>
                          updateStandard(
                            area.id,
                            standard.id,
                            "unit",
                            event.target.value,
                          )
                        }
                        placeholder="Unit (optional)"
                      />
                    </div>
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="ghost"
                onClick={() => addStandard(area.id)}
              >
                Add standard
              </button>
            </div>
          ))}
        </div>
        <button type="button" onClick={addGoalArea}>
          Add another goal area
        </button>
      </section>

      <section className="panel">
        <h2>Section 5 — Weekly Tracker</h2>
        <p className="instruction">
          Track your daily standards each week. Check the box when completed.
          Stacking wins builds confidence!
        </p>
        <div className="tracker-controls">
          <label htmlFor="week-select">Week of</label>
          <input
            id="week-select"
            type="date"
            value={toDateKey(weekStart)}
            onChange={handleWeekChange}
          />
        </div>
        <div className="tracker">
          <div className="tracker-header">
            <span>Standard</span>
            <div className="tracker-days">
              {weekDays.map((date, index) => (
                <span key={toDateKey(date)}>{WEEKDAY_LABELS[index]}</span>
              ))}
            </div>
          </div>
          {allStandards.length === 0 ? (
            <p className="empty">Add standards to start tracking.</p>
          ) : (
            allStandards.map((standard) => (
              <div key={standard.id} className="tracker-row">
                <div className="tracker-info">
                  <strong>{standard.description || "Unnamed standard"}</strong>
                  <span>
                    {standard.goalName} · {standard.frequency}
                    {standard.target
                      ? ` · ${standard.target} ${standard.unit}`
                      : ""}
                  </span>
                </div>
                <div className="tracker-days">
                  {weekDays.map((date) => {
                    const dateKey = toDateKey(date);
                    const checked =
                      plan.weeklyCompletions[standard.id]?.[dateKey] || false;
                    return (
                      <label key={`${standard.id}-${dateKey}`}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCompletion(standard.id, dateKey)}
                        />
                      </label>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="panel footer-note">
        <p>
          Saved locally in your browser. Refresh anytime to continue planning.
        </p>
      </section>
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
