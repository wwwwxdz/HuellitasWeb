import { Pipe, PipeTransform } from '@angular/core';
import { SelectOption } from '../components/select/select';

export type CapitalizeMode = 'none' | 'first' | 'title';

export interface SelectOptionsConfig<T = any> {
  valueKey?: keyof T | string;
  labelKey?: keyof T | string;
  hexKey?: keyof T | string;
  iconKey?: keyof T | string;
  capitalize?: CapitalizeMode | boolean;
}

export type SelectOptionMapper<T> = (item: T, index: number) => SelectOption;

/**
 * Formatea una etiqueta de texto según el modo de capitalización seleccionado.
 */
export function formatOptionLabel(text: string, mode: CapitalizeMode | boolean = 'first'): string {
  if (!text || mode === false || mode === 'none') return text || '';

  if (mode === 'title') {
    return text
      .toLowerCase()
      .split(' ')
      .map((word) => (word ? word.charAt(0).toUpperCase() + word.slice(1) : ''))
      .join(' ');
  }

  // Modo 'first' (o true): solo primera letra de la cadena
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Función utilitaria pura para transformar arrays de cualquier tipo en SelectOption[].
 * Reutilizable en Signals, computeds, servicios y componentes TypeScript.
 */
export function toSelectOptions<T = any>(
  items: readonly T[] | null | undefined,
  configOrValueKey?: keyof T | string | SelectOptionsConfig<T> | SelectOptionMapper<T>,
  labelKeyParam?: keyof T | string,
  capitalizeMode: CapitalizeMode | boolean = 'first'
): SelectOption[] {
  if (!items || !Array.isArray(items) || items.length === 0) {
    return [];
  }

  // 1. Caso: Función mapeadora personalizada
  if (typeof configOrValueKey === 'function') {
    return items.map((item, idx) => (configOrValueKey as SelectOptionMapper<T>)(item, idx));
  }

  // 2. Normalizar configuración
  let valueKey: string | undefined;
  let labelKey: string | undefined;
  let hexKey: string | undefined;
  let iconKey: string | undefined;
  let capitalize: CapitalizeMode | boolean = capitalizeMode;

  if (typeof configOrValueKey === 'object' && configOrValueKey !== null) {
    valueKey = configOrValueKey.valueKey as string;
    labelKey = configOrValueKey.labelKey as string;
    hexKey = configOrValueKey.hexKey as string;
    iconKey = configOrValueKey.iconKey as string;
    capitalize = configOrValueKey.capitalize ?? capitalizeMode;
  } else if (typeof configOrValueKey === 'string') {
    valueKey = configOrValueKey;
    labelKey = labelKeyParam as string;
  }

  return items.reduce<SelectOption[]>((acc, item) => {
    if (item === null || item === undefined) return acc;

    // Caso A: Primitivos (string, number, boolean)
    if (typeof item !== 'object') {
      const strVal = String(item);
      acc.push({
        value: strVal,
        label: formatOptionLabel(strVal, capitalize)
      });
      return acc;
    }

    const obj = item as Record<string, any>;

    // Caso B: Claves explícitas
    if (valueKey && labelKey) {
      const resolvedIcon = iconKey ? obj[iconKey] : (obj['icono_url'] || obj['iconUrl']);
      acc.push({
        value: String(obj[valueKey] ?? ''),
        label: formatOptionLabel(String(obj[labelKey] ?? ''), capitalize),
        ...(hexKey && obj[hexKey] ? { hex: String(obj[hexKey]) } : {}),
        ...(resolvedIcon ? { iconUrl: String(resolvedIcon) } : {}),
      });
      return acc;
    }

    // Caso C: Si ya cumple la interfaz SelectOption
    if ('value' in obj && 'label' in obj) {
      const resolvedIcon = obj['iconUrl'] || obj['icono_url'];
      acc.push({
        value: String(obj['value'] ?? ''),
        label: formatOptionLabel(String(obj['label'] ?? ''), capitalize),
        ...(obj['hex'] ? { hex: String(obj['hex']) } : {}),
        ...(resolvedIcon ? { iconUrl: String(resolvedIcon) } : {}),
      });
      return acc;
    }

    // Caso D: Inferencia Inteligente en Cascada (SOLID / OCP)
    const inferredValue =
      (valueKey ? obj[valueKey] : undefined) ??
      obj['id'] ??
      obj['id_raza'] ??
      obj['id_distrito'] ??
      obj['id_provincia'] ??
      obj['id_especie'] ??
      obj['id_color'] ??
      obj['id_departamento'] ??
      obj['id_usuario'] ??
      obj['code'] ??
      obj['codigo'] ??
      obj['key'] ??
      '';

    const inferredLabel =
      (labelKey ? obj[labelKey] : undefined) ??
      obj['nombre'] ??
      obj['name'] ??
      obj['label'] ??
      obj['descripcion'] ??
      obj['description'] ??
      obj['titulo'] ??
      obj['title'] ??
      obj['text'] ??
      inferredValue;

    const inferredHex = hexKey ? obj[hexKey] : (obj['hex'] || obj['color_hex']);
    const inferredIcon = iconKey ? obj[iconKey] : (obj['icono_url'] || obj['iconUrl']);

    acc.push({
      value: String(inferredValue),
      label: formatOptionLabel(String(inferredLabel), capitalize),
      ...(inferredHex ? { hex: String(inferredHex) } : {}),
      ...(inferredIcon ? { iconUrl: String(inferredIcon) } : {}),
    });

    return acc;
  }, []);
}

@Pipe({
  name: 'appSelectOptions',
  standalone: true,
  pure: true
})
export class SelectOptionsPipe implements PipeTransform {
  transform<T = any>(
    value: readonly T[] | null | undefined,
    configOrValueKey?: keyof T | string | SelectOptionsConfig<T> | SelectOptionMapper<T>,
    labelKey?: keyof T | string,
    capitalize: CapitalizeMode | boolean = 'first'
  ): SelectOption[] {
    return toSelectOptions<T>(value, configOrValueKey, labelKey, capitalize);
  }
}
