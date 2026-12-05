'use client';

import {useEffect, useState} from 'react';
import {Mail, X} from 'lucide-react';

export default function PremiumOwnerContact({petId, petName, close}: {petId: number; petName: string; close: () => void}) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('Loading owner contact…');

  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      try {
        const response = await fetch('/api/connections', {
          method: 'POST', headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({petId}), signal: controller.signal,
        });
        const result = await response.json();
        if (!response.ok) throw Error(result.error || 'Could not load owner contact.');
        setEmail(result.email);
        setStatus('');
      } catch (error) {
        if (!controller.signal.aborted) setStatus(error instanceof Error ? error.message : 'Could not load owner contact.');
      }
    })();
    return () => controller.abort();
  }, [petId]);

  return (
    <section className="subscription-modal owner-contact-modal" role="dialog" aria-modal="true" aria-label={`Contact owner for ${petName}`}>
      <button className="close" aria-label="Close" onClick={close}><X/></button>
      <h2>Contact {petName}&apos;s owner</h2>
      {status && <p role="status">{status}</p>}
      {email && <div className="subscription-owner-details"><a href={`mailto:${email}?subject=${encodeURIComponent(`Petzo introduction for ${petName}`)}`}><Mail size={17}/>{email}</a></div>}
    </section>
  );
}
