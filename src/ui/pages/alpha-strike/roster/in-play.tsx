import React from 'react';
import { FaArrowCircleLeft, FaBook, FaList, FaTh } from "react-icons/fa";
import { FiRefreshCcw } from "react-icons/fi";
import { Link } from 'react-router-dom';
import AlphaStrikeGroup from '../../../../classes/alpha-strike-group';
import { CONST_BATTLETECH_URL } from '../../../../configVars';
import { IASPilotAbility } from '../../../../data/alpha-strike-pilot-abilities';
import { getSpecialAbilityTypeName, IASSpecialAbility } from '../../../../data/alpha-strike-special-abilities';
import { IAppGlobals } from '../../../app-router';
import BattleTechLogo from '../../../components/battletech-logo';
import StandardModal from '../../../components/standard-modal';
import AlphaStrikeUnitSVG from '../../../components/svg/alpha-strike-unit-svg';
import './in-play.scss';
import AlphaStrikeToggleRulerHexes from "./_toggleRulerHexes";

export default class AlphaStrikeRosterInPlay extends React.Component<IInPlayProps, IInPlayState> {

    constructor(props: IInPlayProps) {
        super(props);


        this.state = {
            updated: false,
            showPilotAbility: null,
            showSpecialAbility: null,
            showRules: false,
        };

        this.props.appGlobals.makeDocumentTitle("Playing Alpha Strike");
    }




    toggleCardMode = (
      e: React.FormEvent<HTMLSpanElement>
    ): void => {

      if( e && e.preventDefault ) e.preventDefault();

      let appSettings = this.props.appGlobals.appSettings;

      appSettings.alphaStrikeInPlayCardMode = !appSettings.alphaStrikeInPlayCardMode;
      this.props.appGlobals.saveAppSettings( appSettings );

    }

    resetGroup = (
      e: React.FormEvent<HTMLButtonElement>,
      group: AlphaStrikeGroup,
    ): void => {
      if( e && e.preventDefault ) {
        e.preventDefault();
      }

      this.props.appGlobals.openConfirmDialog(
        "Confirmation",
        "Are you sure you want to reset all the units to full status?",
        "Yes",
        "No, Thank you",
        () => {
          for( let unit of group.members ) {
            if( unit && unit.reset ) {
              unit.reset();
            }

          }

          this.props.appGlobals.saveCurrentASForce( this.props.appGlobals.currentASForce );
        }
      )

    }

    showPilotAbility = ( ability: IASPilotAbility ): void => {
      this.setState({
        showPilotAbility: ability,
      })
    };

    closePilotAbility = (
      e: React.FormEvent<HTMLButtonElement>
    ): void => {
      if( e && e.preventDefault ) e.preventDefault();

      this.setState({
        showPilotAbility: null,
      })
    }

    showSpecialAbility = (
      e: React.FormEvent<HTMLAnchorElement>,
      ability: IASSpecialAbility
    ): void => {
      e.preventDefault();
      this.setState({
        showSpecialAbility: ability,
      })
    };

    closeSpecialAbility = (
      e: React.FormEvent<HTMLButtonElement>
    ): void => {
      if( e && e.preventDefault ) e.preventDefault();

      this.setState({
        showSpecialAbility: null,
      })
    }

    _showRules = (): void => {
      this.setState({ showRules: true });
    }

    _closeRules = (e: React.FormEvent<HTMLButtonElement>): void => {
      if (e && e.preventDefault) e.preventDefault();
      this.setState({ showRules: false });
    }


    render = (): JSX.Element => {
      if(!this.props.appGlobals.currentASForce) {
        return <></>;
      }
      return (
        <>
{this.state.showPilotAbility ? (
<StandardModal
  title={this.state.showPilotAbility.ability+ " (" + this.state.showPilotAbility.cost + ")"}
  show={true}
  onClose={this.closePilotAbility}
>
  <div className='text-center'><em>Pilot Special Ability</em> - <span title="Alpha Strike Commander's Edition">p{this.state.showPilotAbility.asce_page}</span></div>
  {this.state.showPilotAbility.summary.map( (line, lineIndex) => {
    return (
      <p key={lineIndex}>{line}</p>
    )
  })}
</StandardModal>
) : null}

{this.state.showSpecialAbility ? (
<StandardModal
  title={this.state.showSpecialAbility.rawTag + ": " + this.state.showSpecialAbility.name}
  show={true}
  onClose={this.closeSpecialAbility}
>
  <div className='text-center'><em>{getSpecialAbilityTypeName(this.state.showSpecialAbility.type)}</em> - <span title="Alpha Strike Commander's Edition">p{this.state.showSpecialAbility.asce_page}</span></div>

  {this.state.showSpecialAbility.summary.map( (line, lineIndex) => {
    return (
      <p key={lineIndex}>{line}</p>
    )
  })}
</StandardModal>
) : null}

{this.state.showRules ? (
<StandardModal
  title="Alpha Strike Quickstart Rules"
  show={true}
  onClose={this._closeRules}
  className="modal-xl"
>
  <div className="text-center mb-3">
    <em>Alpha Strike: Commander's Edition</em>
  </div>

  <h5>Movement</h5>
  <p>Each 'Mech has a Walk MP and a Run MP. During the Movement Phase, a 'Mech may Walk or Run (and optionally Jump). Walking costs 1 MP per hex, Running costs 1 MP per hex but adds +1 to the Target Number for enemies shooting at you. Jumping uses Jump MP and adds +1 TMM per hex jumped (max +3).</p>

  <h5>Attacking</h5>
  <p>To determine if an attack hits, roll 2D6 and compare to the Target Number (TN). The base TN is the attacker's Skill rating. Add modifiers for range (Short +0, Medium +1, Long +2, Extreme +3), movement of the target (+1 to +3 based on TMM), and other modifiers. If the roll equals or exceeds the TN, the attack hits.</p>

  <h5>Damage</h5>
  <p>Alpha Strike uses a simplified damage system. Each weapon has a Short/Medium/Long damage value. When a hit is scored, apply the damage for the appropriate range band. Damage is applied first to Armor, then to Structure. When all Structure is gone, the unit is Destroyed.</p>

  <h5>Heat</h5>
  <p>Some 'Mechs generate Heat when attacking. Heat is tracked on the Heat Scale. At Heat 1+, the unit suffers -2" movement per heat level. At Heat 3+, the unit must make a Shutdown roll (roll 2D6: 4+ stays on, 1-3 shuts down). Shutdown 'Mechs can be targeted freely.</p>

  <hr />
  <h5>Critical Hits Table (p. 50)</h5>
  <div className="table-responsive">
    <table className="table table-bordered table-sm">
      <thead>
        <tr>
          <th>2D6</th>
          <th>'Mech*</th>
          <th>ProtoMech</th>
          <th>Vehicle</th>
        </tr>
      </thead>
      <tbody>
        <tr><td>2</td><td>Ammo Hit</td><td>Weapon Hit</td><td>Ammo Hit</td></tr>
        <tr><td>3</td><td>Engine Hit</td><td>Weapon Hit</td><td>Crew Stunned</td></tr>
        <tr><td>4</td><td>Fire Control Hit</td><td>Fire Control Hit</td><td>Fire Control Hit</td></tr>
        <tr><td>5</td><td>No Critical Hit</td><td>MP Hit</td><td>Fire Control Hit</td></tr>
        <tr><td>6</td><td>Weapon Hit</td><td>No Critical Hit</td><td>No Critical Hit</td></tr>
        <tr><td>7</td><td>MP Hit</td><td>MP Hit</td><td>No Critical Hit</td></tr>
        <tr><td>8</td><td>Weapon Hit</td><td>No Critical Hit</td><td>No Critical Hit</td></tr>
        <tr><td>9</td><td>No Critical Hit</td><td>MP Hit</td><td>Weapon Hit</td></tr>
        <tr><td>10</td><td>Fire Control Hit</td><td>Unit Destroyed</td><td>Weapon Hit</td></tr>
        <tr><td>11</td><td>Engine Hit</td><td>Weapon Hit</td><td>Crew Killed</td></tr>
        <tr><td>12</td><td>Unit Destroyed</td><td>Weapon Hit</td><td>Engine Hit</td></tr>
      </tbody>
    </table>
  </div>
  <small className="text-muted">* Roll twice for critical hits on IndustrialMechs, and apply both critical hits.</small>

  <hr />
  <h5>To-Hit Modifiers</h5>
  <div className="table-responsive">
    <table className="table table-bordered table-sm">
      <thead>
        <tr>
          <th>Condition</th>
          <th>Modifier</th>
        </tr>
      </thead>
      <tbody>
        <tr><td>Attacker Skill (Green)</td><td>4</td></tr>
        <tr><td>Attacker Skill (Regular)</td><td>3</td></tr>
        <tr><td>Attacker Skill (Veteran)</td><td>2</td></tr>
        <tr><td>Attacker Skill (Elite)</td><td>1</td></tr>
        <tr><td>Range: Short</td><td>+0</td></tr>
        <tr><td>Range: Medium</td><td>+1</td></tr>
        <tr><td>Range: Long</td><td>+2</td></tr>
        <tr><td>Range: Extreme</td><td>+3</td></tr>
        <tr><td>Target TMM 1</td><td>+1</td></tr>
        <tr><td>Target TMM 2</td><td>+2</td></tr>
        <tr><td>Target TMM 3</td><td>+3</td></tr>
        <tr><td>Target TMM 4+</td><td>+4</td></tr>
        <tr><td>Running target</td><td>+1</td></tr>
        <tr><td>Jumping target</td><td>+1 per hex (max +3)</td></tr>
        <tr><td>Prone target (mech)</td><td>-2</td></tr>
      </tbody>
    </table>
  </div>
</StandardModal>
) : null}

          <header className="topmenu">
          <ul className="main-menu">
                <li><Link title="Click here to leave Play Mode (don't worry, you won't lose your current mech statuses)" className="current" to={`${process.env.PUBLIC_URL}/alpha-strike-roster`}><FaArrowCircleLeft /></Link></li>

                {this.props.appGlobals.appSettings.alphaStrikeInPlayCardMode ? (
                  <li title="Switch a large list mode"><span className="current" onClick={this.toggleCardMode}><FaList /></span></li>
                ) : (
                  <li title="Switch to showing 2+ cards per row"><span className="current" onClick={this.toggleCardMode}><FaTh /></span></li>

                )}

                <li>
                  <AlphaStrikeToggleRulerHexes
                    appGlobals={this.props.appGlobals}
                  />
                </li>

                <li>
                  <button
                    className="btn btn-link"
                    onClick={this._showRules}
                    title="Quickstart Rules & Tables"
                    style={{ cursor: "pointer" }}
                  >
                    <FaBook />
                  </button>
                </li>

                <li className="logo">
                    <a
                        href={CONST_BATTLETECH_URL}
                        rel="noopener noreferrer"
                        target="_blank"
                        title="Click here to go to the official BattleTech website!"
                    >
                        <BattleTechLogo />
                    </a>
                </li>

            </ul>

          </header>
          {this.props.appGlobals.currentASForce.groups.map( (group, groupIndex) => {
            if( group.members.length === 0) {
              return (<></>);
            }
            return (
              <React.Fragment key={groupIndex}>
              <div className="text-section lr-margin">
                <h2>
                  {group.isUnderStrength() ? (
                    <button
                      className="pull-right btn-primary btn-sm"
                      title={"Click here to reset the damage for this " + group.groupLabel + ". You'll be prompted for confirmation."}
                      onClick={(e) => this.resetGroup( e, group )}
                    >
                      <FiRefreshCcw />&nbsp;Reset
                    </button>
) : null}

{this.state.showRules ? (
<StandardModal
  title="Alpha Strike Quickstart Rules"
  show={true}
  onClose={this._closeRules}
>
  <div className="text-center mb-3">
    <em>Alpha Strike: Commander's Edition</em>
  </div>
  <p><strong>In Progress:</strong> Quickstart Rules and tables will be added here.</p>
  <p>Bitte kopiere den Text der Tabellen als Nachricht, um sie einzufügen.</p>
</StandardModal>
) : null}


                  {group.getName(groupIndex + 1)}
                </h2>
                <div className="section-content">
                  <div className="row">
                  {group.formationBonus!.Name!=="None"?(
                    <>
                    <div className={this.props.appGlobals.appSettings.alphaStrikeInPlayCardMode ? "col-md-12" : "col-md-12"}>
                      <p><strong>Bonus</strong>:&nbsp;
                      <em>{group.formationBonus!.Name}</em> - {group.formationBonus!.BonusDescription}</p>
                    </div>
                    </>
                  ) : null
                  }
                  {group.members.map( (unit, unitIndex) => {
                    // if( unitIndex === 0 && group.members[unitIndex +1 ])

                    // let newInstance = new AlphaStrikeUnit( unit.export() );
                    return (
                    <React.Fragment key={unitIndex}>
                      <div className={this.props.appGlobals.appSettings.alphaStrikeInPlayCardMode ? "col-md-6 col-lg-6 col-xl-3 col-xxl-2" : "col-md-12"}>
                        <AlphaStrikeUnitSVG
                          asUnit={unit}
                          inPlay={true}
                          appGlobals={this.props.appGlobals}
                          className="small-margins"
                          measurementsInHexes={this.props.appGlobals.appSettings.alphaStrikeMeasurementsInHexes}
                          showSpecialAbility={this.showSpecialAbility}
                          showPilotAbility={this.showPilotAbility}
                        />
                      </div>
                    </React.Fragment>
                    )
                  })}

                  </div>
              </div>
              </div>
            </React.Fragment>
            )
          })}
        </>
      );
    }
}

interface IInPlayProps {
  appGlobals: IAppGlobals;

}

interface IInPlayState {
  updated: boolean;
  showPilotAbility: IASPilotAbility | null,
  showSpecialAbility: IASSpecialAbility | null,
  showRules: boolean;
}