import Avatar from '../../components/Avatar';
import NameplateBanner from '../../components/NameplateBanner';
import UserName from '../../components/UserName';
import { statusOf } from './statuses';
import './MemberList.css';

export default function MemberList({ members }) {
  const available = members.filter((member) => statusOf(member.status_id).online).length;

  return (
    <aside className="app-members" aria-label="Members">
      <h2 className="app-members__title">
        Members: {members.length} (Available: {available})
      </h2>
      <ul className="member-list">
        {members.map((member) => {
          const status = statusOf(member.status_id);
          return (
            <li key={member.id} className={`member-list__item${status.online ? '' : ' is-offline'}`}>
              <span className="member-list__avatar">
                <Avatar user={member} size={36} />
                <span
                  className="member-list__status"
                  style={{ background: status.color }}
                  title={status.label}
                />
              </span>
              <NameplateBanner url={member.nameplate_url} className="member-list__identity">
                <UserName user={member} className="member-list__name" />
                <span className="sr-only">({status.label})</span>
              </NameplateBanner>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
