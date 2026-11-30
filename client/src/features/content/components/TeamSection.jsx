import { useEffect, useState } from "react";
import { SectionHeading } from "../../../components/common";
import { getTeam } from "../contentApi.js";
import TeamCard from "./TeamCard.jsx";
import "../content.css";

// A "Meet the team" block for the Home or About page. No props: it loads its own data.
// Shows nothing at all if there are no team members or the server can't be reached.
export default function TeamSection() {
  const [members, setMembers] = useState([]);

  useEffect(() => {
    getTeam().then(setMembers).catch(() => setMembers([]));
  }, []);

  if (members.length === 0) return null;
  return (
    <section className="container py-5">
      <SectionHeading eyebrow="Our team" title="Meet the people behind your trip" />
      <div className="team-grid">
        {members.map((m) => <TeamCard key={m._id} member={m} />)}
      </div>
    </section>
  );
}
