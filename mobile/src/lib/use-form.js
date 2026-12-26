import { useState } from "react";
import { SignInError } from "./auth-client";

/**
 * State for a form whose fields explain what is wrong with them.
 * checks: { field: (value, allValues) => message or null }
 */
export function useForm({ initial, checks, onSubmit }) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  function findErrors(current) {
    const found = Object.keys(checks).map((name) => [name, checks[name](current[name], current)]);
    return Object.fromEntries(found.filter(([, message]) => message));
  }

  function change(name, value) {
    const next = { ...values, [name]: value };
    setValues(next);
    // A shown problem goes away once it is fixed. New ones wait for blur or submit.
    const found = findErrors(next);
    setErrors((shown) => Object.fromEntries(Object.keys(shown).filter((key) => found[key]).map((key) => [key, found[key]])));
    return next;
  }

  function checkOne(name) {
    if (!values[name]) return;
    const message = checks[name]?.(values[name], values);
    if (message) setErrors((shown) => ({ ...shown, [name]: message }));
  }

  async function submit(current = values) {
    if (busy) return;
    setProblem("");
    const found = findErrors(current);
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      await onSubmit(current);
    } catch (error) {
      if (error instanceof SignInError && error.field in current) setErrors({ [error.field]: error.message });
      else setProblem(error.message);
    } finally {
      setBusy(false);
    }
  }

  const bind = (name) => ({
    value: values[name],
    error: errors[name],
    onChangeText: (value) => change(name, value),
    onBlur: () => checkOne(name),
  });

  return { values, problem, setProblem, busy, change, submit, bind };
}
