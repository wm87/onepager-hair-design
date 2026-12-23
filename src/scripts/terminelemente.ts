/** Sucht Elemente der Buchung über ihr `data-`-Attribut und meldet Lücken im Markup sofort. */
export function erstelleFinder(wurzel: HTMLElement) {
  const findeAls = <T extends HTMLElement>(typ: new () => T, name: string): T => {
    const element = wurzel.querySelector(`[data-${name}]`);
    if (!(element instanceof typ)) throw new Error(`Terminbuchung: [data-${name}] fehlt.`);
    return element;
  };
  return { findeAls, finde: (name: string) => findeAls(HTMLElement, name) };
}

/** Kopie des ersten Elements einer `<template>`-Vorlage. */
export function ausVorlage(wurzel: HTMLElement, name: string): HTMLElement {
  const vorlage = erstelleFinder(wurzel).findeAls(HTMLTemplateElement, `vorlage-${name}`);
  return vorlage.content.firstElementChild?.cloneNode(true) as HTMLElement;
}

export function setzeText(bereich: ParentNode, selektor: string, text: string): void {
  const ziel = bereich.querySelector(selektor);
  if (ziel) ziel.textContent = text;
}
