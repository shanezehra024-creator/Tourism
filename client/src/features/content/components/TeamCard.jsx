import { resolveImageUrl } from "../../../services/uploadApi.js";
import "../content.css";

// One team member. <TeamCard member={{ name, role, bio, photo }} />
// Without a photo it shows the first letter of the name instead.
export default function TeamCard({ member }) {
  return (
    <article className="team-card">
      {member.photo
        ? <img className="team-photo" src={resolveImageUrl(member.photo)} alt={member.name} />
        : <div className="team-photo team-photo-fallback" aria-hidden="true">{member.name.charAt(0).toUpperCase()}</div>}
      <h3 className="team-name">{member.name}</h3>
      {member.role && <p className="team-role">{member.role}</p>}
      {member.bio && <p className="team-bio">{member.bio}</p>}
    </article>
  );
}
