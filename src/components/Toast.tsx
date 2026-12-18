import { useTrip } from "../state/TripContext";
import { cx } from "../lib/utils";
import s from "./Toast.module.css";

export function Toast() {
  const { toastMessage } = useTrip();
  return (
    <div className={cx(s.toast, toastMessage && s.show)} role="status">
      {toastMessage}
    </div>
  );
}
