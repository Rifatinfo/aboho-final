import { useParams } from 'next/navigation';
import { useEffect } from 'react';


export function ScrollToTop() {
  const { pathname } = useParams();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}
