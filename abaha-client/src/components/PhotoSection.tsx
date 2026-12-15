import React from 'react';
import { SectionHeading } from './news/SectionHeading';
import { photos } from './home/home';

export function PhotoSection() {
  return (
    <section className="w-full bg-brand py-12 md:py-16">
      <div className="mx-auto max-w-[1105px] px-5">
        <SectionHeading title="ছবি" dark />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {photos.map((p) => (
            <a key={p.title} href="#" className="group flex flex-col overflow-hidden bg-brand-light">
              <div className="aspect-[4/3] overflow-hidden">
                <img
                  src={p.image}
                  alt=""
                  className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                />
              </div>
              <div className="px-4 py-3">
                <span className="text-xs text-white/70">{p.category}</span>
                <h3 className="mt-0.5 text-[15px] font-semibold leading-snug text-white">{p.title}</h3>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
