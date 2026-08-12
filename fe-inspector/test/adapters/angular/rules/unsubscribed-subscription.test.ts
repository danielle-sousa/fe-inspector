import {expect} from 'chai';

import { unsubscribedSubscriptionRule } from '../../../../src/adapters/angular/rules/unsubscribed-subscription.js';
import {parseTypeScript} from '../../../../src/core/parse-typescript.js';

function check(sourceText: string) {
  const ast = parseTypeScript(sourceText, 'fake-component.ts');
  return unsubscribedSubscriptionRule.check(ast, 'fake-component.ts');
}

describe('angular/unsubscribed-subscription', () => {
  it('flags a .subscribe() with no takeUntil and no assignment inside a @Component', () => {
    const findings = check(`
      @Component({selector: 'app-example'})
      class ExampleComponent {
        ngOnInit() {
          this.someService.getData().subscribe(data => this.data = data);
        }
      }
    `);

    expect(findings).to.have.lengthOf(1);

    const [firstFinding] = findings;
    if (!firstFinding) throw new Error('expected a finding, got none');

    expect(firstFinding.ruleId).to.equal('angular/unsubscribed-subscription');
    expect(firstFinding.severity).to.equal('warning');
  });

  it('does not flag when the observable is piped through takeUntil', () => {
    const findings = check(`
      @Component({selector: 'app-example'})
      class ExampleComponent {
        ngOnInit() {
          this.someService.getData().pipe(takeUntil(this.destroy$)).subscribe(data => this.data = data);
        }
      }
    `);

    expect(findings).to.have.lengthOf(0);
  });

  it('does not flag when the subscription is assigned to a class field', () => {
    const findings = check(`
      @Component({selector: 'app-example'})
      class ExampleComponent {
        ngOnInit() {
          this.dataSub = this.someService.getData().subscribe(data => this.data = data);
        }
      }
    `);

    expect(findings).to.have.lengthOf(0);
  });

  it('does not flag .subscribe() outside a @Component/@Directive class (documented scope limit)', () => {
    const findings = check(`
      @Injectable({providedIn: 'root'})
      class ExampleService {
        watch() {
          this.someSource.subscribe(data => this.cache = data);
        }
      }
    `);

    expect(findings).to.have.lengthOf(0);
  });
});