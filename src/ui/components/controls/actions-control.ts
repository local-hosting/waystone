/**
 * Labeled Actions Control
 *
 * Text buttons in MapLibre ctrl-group chrome for host-specific actions.
 *
 * Usage:
 * <ws-control-actions
 *   position="bottom-right"
 *   actions='[{"id":"save","label":"Save view"}]'
 * ></ws-control-actions>
 *
 * Set `savedCamera` to a `createSavedMapCamera` controller to show Save map position
 * only after the view moves. Dispatches bubbling `action` with `detail: { id: string }`.
 * Failed saves also dispatch `save-error`.
 */

import type { SavedMapCamera } from '@local-hosting/waystone/core/map-session';
import { MAP_VIEW_SCOPE_CONTROL_ACTIONS } from '../../map-view-scope/map-view-scope-control-actions';
import { BaseControl } from '../base-control';
import {
  createLabeledActionsControl,
  parseLabeledActionsAttribute,
  type LabeledAction,
} from './create-labeled-actions-control';

export class ActionsControlElement extends BaseControl {
  static observedAttributes = ['position', 'actions', 'aria-label', 'save-disabled'];

  private cameraController: SavedMapCamera | null = null;
  private unsubscribeCamera: (() => void) | null = null;
  private renderedCameraActions = '';

  /** Binds this control to a saved-camera controller, which then owns the save action. */
  get savedCamera(): SavedMapCamera | null {
    return this.cameraController;
  }

  set savedCamera(controller: SavedMapCamera | null) {
    this.unsubscribeCamera?.();
    this.unsubscribeCamera = null;
    this.cameraController = controller ?? null;
    this.bindCamera();
    this.refreshCameraActions(true);
  }

  override async connectedCallback(): Promise<void> {
    this.bindCamera();
    await super.connectedCallback();
  }

  override disconnectedCallback(): void {
    this.unsubscribeCamera?.();
    this.unsubscribeCamera = null;
    super.disconnectedCallback();
  }

  private bindCamera(): void {
    if (!this.cameraController || this.unsubscribeCamera) return;
    this.unsubscribeCamera = this.cameraController.subscribe(() => this.refreshCameraActions());
  }

  private getActions(): LabeledAction[] {
    if (!this.cameraController) {
      return parseLabeledActionsAttribute(this.getAttribute('actions'));
    }
    const state = this.cameraController.getState();
    const disabled = this.getAttribute('save-disabled');
    const saveDisabled = disabled !== null && disabled !== 'false';
    if (!state.viewDirty || state.saving || saveDisabled || !this.cameraController.canSave()) {
      return [];
    }
    return MAP_VIEW_SCOPE_CONTROL_ACTIONS.filter((action) => action.id === 'save').map(
      (action) => ({ ...action }),
    );
  }

  private refreshCameraActions(force = false): void {
    const next = JSON.stringify(this.getActions());
    if (!force && next === this.renderedCameraActions) return;
    this.renderedCameraActions = next;
    if (this.control) {
      (this.control as ReturnType<typeof createLabeledActionsControl>).rebuild?.();
    }
  }

  protected getDefaultPosition(): string {
    return 'bottom-right';
  }

  protected async createControl(): Promise<ReturnType<typeof createLabeledActionsControl>> {
    return createLabeledActionsControl({
      getActions: () => this.getActions(),
      groupLabel: this.getAttribute('aria-label') ?? 'Map actions',
      onAction: (id) => {
        if (this.cameraController && id === 'save') {
          void this.cameraController.save().catch((error: unknown) => {
            this.dispatchEvent(
              new CustomEvent('save-error', {
                detail: { error },
                bubbles: true,
                composed: true,
              }),
            );
          });
        }
        this.dispatchEvent(
          new CustomEvent('action', {
            detail: { id },
            bubbles: true,
            composed: true,
          }),
        );
      },
    });
  }

  protected handleAttributeChange(
    name: string,
    oldValue: string | null,
    newValue: string | null,
  ): void {
    if (name === 'save-disabled') {
      this.refreshCameraActions();
      return;
    }
    if (name === 'actions' && this.control && oldValue !== newValue) {
      const labeledControl = this.control as ReturnType<typeof createLabeledActionsControl>;
      labeledControl.rebuild?.();
      return;
    }
    this.handleRecreateableAttributeChange(name, oldValue, newValue, ['aria-label']);
  }
}

if (!customElements.get('ws-control-actions')) {
  customElements.define('ws-control-actions', ActionsControlElement);
}
