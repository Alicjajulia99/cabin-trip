import { useTrip } from "../state/TripContext";
import { colorFor, cx, initials } from "../lib/utils";
import s from "./Avatar.module.css";

interface Props {
  uid: string;
  small?: boolean;
  /** Keeps the space but hides the circle (used in chat bubble runs). */
  ghost?: boolean;
}

export function Avatar({ uid, small, ghost }: Props) {
  const { nameOf } = useTrip();
  const name = nameOf(uid);
  return (
    <span className={cx(s.av, small && s.sm, ghost && s.ghost)} style={{ background: colorFor(uid) }} title={name}>
      {initials(name)}
    </span>
  );
}
