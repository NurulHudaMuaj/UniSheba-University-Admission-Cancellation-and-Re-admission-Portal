import React, { useEffect, useState } from 'react';

export default function AccountPhoto({ account, imageClass, fallbackClass }) {
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => setUnavailable(false), [account?.id, account?.photo_path]);
  const initials = (account?.name || "Student").split(/\s+/).filter(Boolean).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  if (account?.role === "STUDENT" && account.photo_path && !unavailable) {
    return <img className={imageClass} src={"/api/auth/photo?account=" + encodeURIComponent(account.id)} alt={(account.name || "Student") + " profile"} onError={() => setUnavailable(true)} />;
  }
  return <div className={fallbackClass} aria-label="Student photograph unavailable">{initials}</div>;
}
