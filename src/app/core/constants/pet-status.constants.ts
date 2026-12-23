/**
 * Estados oficiales de un reporte de mascota.
 * Centraliza los códigos numéricos para evitar números mágicos en la app.
 */
export const PET_STATUS = {
  ENCONTRADO: 1,
  PERDIDO: 2,
  AVISTADO: 3,
  REUNIDO: 4,
  EN_ADOPCION: 5,
  ADOPTADO: 6,
} as const;

export type PetStatusCode = (typeof PET_STATUS)[keyof typeof PET_STATUS];

export interface PetResolutionAction {
  targetStatus: typeof PET_STATUS.REUNIDO | typeof PET_STATUS.ADOPTADO;
  question: string;
  helperText: string;
  buttonLabel: string;
  modalTitle: string;
  modalHeading: string;
  modalDescription: string;
  confirmLabel: string;
  successToast: string;
}

/** Indica si el reporte ya fue cerrado satisfactoriamente (reunido o adoptado). */
export function isClosedPetStatus(estado: number | null | undefined): boolean {
  return estado === PET_STATUS.REUNIDO || estado === PET_STATUS.ADOPTADO;
}

/** Devuelve la acción de cierre disponible para el dueño según el estado actual. */
export function getPetResolutionAction(
  estado: number | null | undefined,
  petName?: string | null,
): PetResolutionAction | null {
  const name = petName?.trim() || 'tu mascota';

  if (estado === PET_STATUS.PERDIDO || estado === PET_STATUS.AVISTADO) {
    return {
      targetStatus: PET_STATUS.REUNIDO,
      question: `¿Ya encontraste a ${name}?`,
      helperText: 'Márcala como reunida para cerrar la alerta y celebrar el reencuentro.',
      buttonLabel: '¡Ya la encontré!',
      modalTitle: 'Confirmar reencuentro',
      modalHeading: `¿${name} ya está de vuelta en casa?`,
      modalDescription:
        'La publicación pasará a estado Reunido, dejará de mostrarse como alerta activa y se sumará a las historias de reencuentro de la comunidad.',
      confirmLabel: 'Sí, ya está en casa',
      successToast: '¡Qué alegría! La mascota fue marcada como reunida.',
    };
  }

  if (estado === PET_STATUS.ENCONTRADO) {
    return {
      targetStatus: PET_STATUS.REUNIDO,
      question: `¿${name} ya volvió con su familia?`,
      helperText: 'Márcala como reunida para avisar a la comunidad que ya está a salvo.',
      buttonLabel: 'Marcar como reunida',
      modalTitle: 'Confirmar reencuentro',
      modalHeading: `¿Confirmas que ${name} ya volvió con su dueño?`,
      modalDescription:
        'El reporte pasará a estado Reunido y dejará de aparecer como búsqueda activa.',
      confirmLabel: 'Sí, ya fue reunida',
      successToast: '¡Genial! El reporte fue marcado como reunido.',
    };
  }

  if (estado === PET_STATUS.EN_ADOPCION) {
    return {
      targetStatus: PET_STATUS.ADOPTADO,
      question: `¿${name} ya encontró un hogar?`,
      helperText: 'Márcala como adoptada para cerrar la publicación de adopción.',
      buttonLabel: 'Marcar como adoptada',
      modalTitle: 'Confirmar adopción',
      modalHeading: `¿Confirmas que ${name} ya fue adoptada?`,
      modalDescription:
        'La ficha pasará a estado Adoptado y dejará de mostrarse como disponible en Adopciones.',
      confirmLabel: 'Sí, ya fue adoptada',
      successToast: '¡Felicidades! La mascota fue marcada como adoptada.',
    };
  }

  return null;
}
