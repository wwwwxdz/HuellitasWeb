import { Injectable, inject, signal, computed, NgZone } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, of, shareReplay, finalize } from 'rxjs';
import { ConfigService } from './config.service';
import { Chat, ChatsResponse, Mensaje, MensajesResponse } from '../models/chat.model';
import { AuthService } from '../auth/auth.service';
import { ChatWsService } from './chat-ws.service';

@Injectable({ providedIn: 'root' })
export class ChatService {
  private readonly http = inject(HttpClient);
  private readonly configService = inject(ConfigService);
  private readonly auth = inject(AuthService);
  private readonly chatWs = inject(ChatWsService);
  private readonly zone = inject(NgZone);

  private get apiUrl() {
    return `${this.configService.apiUrl()}/chats`;
  }

  // ─── Signals de Estado ──────────────────────────────────────────────────
  private readonly _chats = signal<Chat[]>([]);
  private readonly _isLoading = signal<boolean>(false);
  private readonly _unreadCount = signal<number>(0);

  private hasLoaded = false;
  private inFlightChats$: Observable<ChatsResponse> | null = null;
  private unreadCountInFlight = false;

  /** Señal pública de solo lectura con la lista de chats */
  readonly chats = this._chats.asReadonly();
  /** Señal pública de solo lectura del estado de carga */
  readonly isLoading = this._isLoading.asReadonly();
  /** Conteo global de mensajes no leídos (GET /api/v1/chats/unread-count) */
  readonly unreadCount = this._unreadCount.asReadonly();
  /** Alias retrocompatible para templates que consuman unreadChatsCount */
  readonly unreadChatsCount = this._unreadCount.asReadonly();

  /** Total de chats disponibles */
  readonly totalChats = computed(() => this._chats().length);

  constructor() {
    // Mantener unreadCount sincronizado cuando llegan eventos del WebSocket de chat
    this.chatWs.events$.subscribe((event) => {
      if (!event || !this.auth.isAuthenticated()) return;

      if (event.tipo === 'mensaje') {
        const myId = this.auth.usuario()?.id_usuario;
        const senderId = event.payload?.remitente?.id_usuario;
        if (senderId && senderId !== myId) {
          this.zone.run(() => this._unreadCount.update((c) => c + 1));
          this.fetchUnreadCount();
        }
      } else if (event.tipo === 'leido') {
        this.fetchUnreadCount();
      }
    });
  }

  // ─── HTTP ────────────────────────────────────────────────────────────────

  /**
   * Obtiene el conteo ligero de mensajes no leídos: GET /api/v1/chats/unread-count.
   * Deduplica peticiones concurrentes en vuelo.
   */
  fetchUnreadCount(): void {
    if (this.unreadCountInFlight) return;
    this.unreadCountInFlight = true;

    this.http
      .get<{ count: number }>(`${this.apiUrl}/unread-count`)
      .pipe(finalize(() => (this.unreadCountInFlight = false)))
      .subscribe({
        next: (res) => this.zone.run(() => this._unreadCount.set(res?.count ?? 0)),
        error: () => {},
      });
  }

  /** Abre o recupera un chat con otro usuario */
  openOrCreate(idUsuarioDos: string): Observable<Chat> {
    return this.http.post<Chat>(this.apiUrl, { id_usuario_dos: idUsuarioDos });
  }

  /**
   * Lista todos los chats del usuario autenticado y actualiza la señal interna.
   * Reutiliza el estado cargado (o la petición en vuelo) salvo que se pase `force = true`.
   */
  getMisChats(force = false): Observable<ChatsResponse> {
    if (!force && this.hasLoaded) {
      const current = this._chats();
      return of({ data: current, total: current.length });
    }

    if (this.inFlightChats$) {
      return this.inFlightChats$;
    }

    this._isLoading.set(true);
    this.inFlightChats$ = this.http.get<ChatsResponse>(this.apiUrl).pipe(
      tap((res: ChatsResponse) => {
        const list = res.data ?? [];
        this._chats.set(list);
        this.hasLoaded = true;
      }),
      finalize(() => {
        this._isLoading.set(false);
        this.inFlightChats$ = null;
      }),
      shareReplay(1)
    );

    return this.inFlightChats$;
  }

  /** Actualiza o añade un chat a la lista local (Signal) */
  upsertChat(chat: Chat): void {
    this._chats.update((prev) => {
      const idx = prev.findIndex((c) => c.id_chat === chat.id_chat);
      if (idx === -1) return [chat, ...prev];
      const next = [...prev];
      next[idx] = chat;
      return next;
    });
  }

  /** Elimina un chat de la lista local (Signal) */
  removeChat(idChat: string): void {
    this._chats.update((prev) => prev.filter((c) => c.id_chat !== idChat));
  }

  /** Historial de mensajes paginado */
  getMensajes(idChat: string, page = 1, limit = 30): Observable<MensajesResponse> {
    return this.http.get<MensajesResponse>(
      `${this.apiUrl}/${idChat}/mensajes?page=${page}&limit=${limit}`,
    );
  }

  /** Marca todos los mensajes del otro usuario como leídos y actualiza unreadCount */
  marcarLeidos(idChat: string): Observable<void> {
    const target = this._chats().find((c) => c.id_chat === idChat);
    const unreadInChat = target?.mensajes_sin_leer ?? 0;

    return this.http.put<void>(`${this.apiUrl}/${idChat}/leidos`, {}).pipe(
      tap(() => {
        this._chats.update((prev) =>
          prev.map((c) => {
            if (c.id_chat === idChat) {
              return {
                ...c,
                mensajes_sin_leer: 0,
                ultimo_mensaje: c.ultimo_mensaje ? { ...c.ultimo_mensaje, leido: true } : null,
              };
            }
            return c;
          })
        );

        if (unreadInChat > 0) {
          this._unreadCount.update((c) => Math.max(0, c - unreadInChat));
        } else {
          this.fetchUnreadCount();
        }
      })
    );
  }

  /** Oculta (elimina) el chat solo para el usuario actual */
  hideChat(idChat: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${idChat}`);
  }

  /** Envía un mensaje con reporte embebido via HTTP */
  sendReporteMessage(idChat: string, idReporte: string, contenido = ''): Observable<Mensaje> {
    return this.http.post<Mensaje>(`${this.apiUrl}/${idChat}/mensajes`, {
      tipo: 'reporte',
      id_reporte_mascota: idReporte,
      contenido,
    });
  }

  reset(): void {
    this.hasLoaded = false;
    this.inFlightChats$ = null;
    this.unreadCountInFlight = false;
    this._chats.set([]);
    this._unreadCount.set(0);
  }
}
